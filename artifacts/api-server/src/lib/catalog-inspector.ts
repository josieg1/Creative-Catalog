import { lookup } from "node:dns/promises";
import { request as httpRequest, type IncomingHttpHeaders, type RequestOptions } from "node:http";
import { isIP } from "node:net";
import { request as httpsRequest } from "node:https";
import { brotliDecompressSync, gunzipSync, inflateSync } from "node:zlib";
import {
  InspectCatalogLinkResponse,
  inspectCatalogLinkResponseCategoryMax,
  inspectCatalogLinkResponseCollectionTypeMax,
  inspectCatalogLinkResponseCreatorsItemMax,
  inspectCatalogLinkResponseCreatorsMax,
  inspectCatalogLinkResponseDateEndMax,
  inspectCatalogLinkResponseDateEndMin,
  inspectCatalogLinkResponseDateStartMax,
  inspectCatalogLinkResponseDateStartMin,
  inspectCatalogLinkResponseDescriptionMax,
  inspectCatalogLinkResponseFormatsItemMax,
  inspectCatalogLinkResponseFormatsMax,
  inspectCatalogLinkResponseMediumsItemMax,
  inspectCatalogLinkResponseMediumsMax,
  inspectCatalogLinkResponsePeriodsItemMax,
  inspectCatalogLinkResponsePeriodsMax,
  inspectCatalogLinkResponsePlacesItemMax,
  inspectCatalogLinkResponsePlacesMax,
  inspectCatalogLinkResponseSourceTypeMax,
  inspectCatalogLinkResponseTagsItemMax,
  inspectCatalogLinkResponseTagsItemMin,
  inspectCatalogLinkResponseTagsItemRegExp,
  inspectCatalogLinkResponseTagsMax,
  inspectCatalogLinkResponseTitleMax,
  inspectCatalogLinkResponseTopicsItemMax,
  inspectCatalogLinkResponseTopicsMax,
} from "@workspace/api-zod";
import {
  type CatalogFacetValues,
  inferCatalogCategory,
  inferCatalogFacets,
  tagsFromCatalogFacets,
} from "./catalog-facets";
import { findImageCandidates } from "./catalog-images";

const MAX_HTML_BYTES = 2 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_REDIRECTS = 4;
const MAX_PAGE_TEXT_CHARS = 7_000;

type SafeAddress = { address: string; family: number };
type HtmlResponse = {
  statusCode: number;
  headers: IncomingHttpHeaders;
  body: string;
};

export class CatalogInspectError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "CatalogInspectError";
  }
}

export function decodeHtmlResponseBody(body: Buffer, rawEncoding?: string | string[]): Buffer {
  const encodings = (Array.isArray(rawEncoding) ? rawEncoding.join(",") : rawEncoding ?? "")
    .split(",")
    .map((encoding) => encoding.trim().toLowerCase())
    .filter((encoding) => encoding && encoding !== "identity")
    .reverse();

  try {
    let decoded = body;
    for (const encoding of encodings) {
      const options = { maxOutputLength: MAX_HTML_BYTES };
      if (encoding === "gzip" || encoding === "x-gzip") decoded = gunzipSync(decoded, options);
      else if (encoding === "deflate") decoded = inflateSync(decoded, options);
      else if (encoding === "br") decoded = brotliDecompressSync(decoded, options);
      else throw new Error("Unsupported content encoding");
    }
    if (decoded.byteLength > MAX_HTML_BYTES) {
      throw new CatalogInspectError("That page is too large to preview.", 422);
    }
    return decoded;
  } catch (error) {
    if (error instanceof CatalogInspectError) throw error;
    if (error && typeof error === "object" && "code" in error && error.code === "ERR_BUFFER_TOO_LARGE") {
      throw new CatalogInspectError("That page is too large to preview.", 422);
    }
    throw new CatalogInspectError("That page uses an unsupported response format.", 422);
  }
}

function isPublicIpv4(address: string): boolean {
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return false;
  }

  const [first, second, third] = parts;
  if (
    first === 0 ||
    first === 10 ||
    first === 127 ||
    first >= 224 ||
    (first === 100 && second >= 64 && second <= 127) ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 0) ||
    (first === 192 && second === 168) ||
    (first === 192 && second === 88 && third === 99) ||
    (first === 198 && (second === 18 || second === 19 || (second === 51 && third === 100))) ||
    (first === 203 && second === 0 && third === 113)
  ) {
    return false;
  }

  return true;
}

function isPublicIp(address: string, family: number): boolean {
  if (family === 4) return isPublicIpv4(address);
  if (family !== 6) return false;

  const normalized = address.toLowerCase().split("%")[0];
  if (
    !/^[23]/.test(normalized) ||
    normalized.startsWith("2001:db8:") ||
    normalized.startsWith("2001:0000:") ||
    normalized.startsWith("2001:2:") ||
    normalized.startsWith("2001:10:") ||
    normalized.startsWith("3fff:") ||
    normalized.startsWith("::ffff:")
  ) {
    return false;
  }

  return true;
}

function normalizePublicUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new CatalogInspectError("Paste a valid public website link.", 400);
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new CatalogInspectError("Only public HTTP and HTTPS links can be inspected.", 400);
  }
  if (url.username || url.password) {
    throw new CatalogInspectError("Links containing sign-in credentials cannot be inspected.", 400);
  }
  if (url.port && !((url.protocol === "http:" && url.port === "80") || (url.protocol === "https:" && url.port === "443"))) {
    throw new CatalogInspectError("Only standard public website ports can be inspected.", 400);
  }

  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  if (
    !hostname ||
    !hostname.includes(".") ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".test") ||
    hostname.endsWith(".invalid") ||
    hostname.endsWith(".onion") ||
    isIP(hostname)
  ) {
    throw new CatalogInspectError("This feature can read public website domains only.", 400);
  }

  url.hash = "";
  return url;
}

async function resolvePublicAddress(hostname: string): Promise<SafeAddress> {
  let addresses: SafeAddress[];
  let dnsTimer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_resolve, reject) => {
      dnsTimer = setTimeout(() => reject(new Error("DNS lookup timed out")), 3_000);
    });
    addresses = await Promise.race([lookup(hostname, { all: true, verbatim: true }), timeout]);
  } catch {
    throw new CatalogInspectError("That website could not be reached.", 422);
  } finally {
    if (dnsTimer) clearTimeout(dnsTimer);
  }

  if (!addresses.length || addresses.some(({ address, family }) => !isPublicIp(address, family))) {
    throw new CatalogInspectError("This feature can read public websites only.", 400);
  }

  return addresses[0];
}

function createPinnedLookup(url: URL, pinned: SafeAddress): NonNullable<RequestOptions["lookup"]> {
  return ((hostname: string, options: { all?: boolean }, callback: (...args: never[]) => void) => {
    if (hostname.toLowerCase() !== url.hostname.toLowerCase()) {
      callback(new Error("Unexpected hostname during connection") as never);
      return;
    }
    if (options?.all) {
      callback(null as never, [{ address: pinned.address, family: pinned.family }] as never);
      return;
    }
    callback(null as never, pinned.address as never, pinned.family as never);
  }) as NonNullable<RequestOptions["lookup"]>;
}

function requestHtml(url: URL, pinned: SafeAddress): Promise<HtmlResponse> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let requestTimer: ReturnType<typeof setTimeout> | undefined;
    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      if (requestTimer) clearTimeout(requestTimer);
      reject(error);
    };

    const requestOptions: RequestOptions = {
      protocol: url.protocol,
      hostname: url.hostname,
      port: url.port || (url.protocol === "https:" ? 443 : 80),
      path: `${url.pathname}${url.search}`,
      method: "GET",
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "Accept-Encoding": "gzip, deflate, br",
        "User-Agent": "MarginNotesLinkPreview/1.0",
      },
      lookup: createPinnedLookup(url, pinned),
    };
    const onResponse = (response: import("node:http").IncomingMessage) => {
      const statusCode = response.statusCode ?? 0;
      const contentLength = Number(response.headers["content-length"] ?? 0);
      if (contentLength > MAX_HTML_BYTES) {
        response.resume();
        fail(new CatalogInspectError("That page is too large to preview.", 422));
        return;
      }
      if (statusCode >= 300 && statusCode < 400 && response.headers.location) {
        response.resume();
        settled = true;
        if (requestTimer) clearTimeout(requestTimer);
        resolve({ statusCode, headers: response.headers, body: "" });
        return;
      }

      const chunks: Buffer[] = [];
      let bytes = 0;
      response.on("data", (chunk: Buffer | string) => {
        if (settled) return;
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        bytes += buffer.length;
        if (bytes > MAX_HTML_BYTES) {
          fail(new CatalogInspectError("That page is too large to preview.", 422));
          request.destroy();
          return;
        }
        chunks.push(buffer);
      });
      response.on("end", () => {
        if (settled) return;
        try {
          const decoded = decodeHtmlResponseBody(Buffer.concat(chunks), response.headers["content-encoding"]);
          settled = true;
          if (requestTimer) clearTimeout(requestTimer);
          resolve({ statusCode, headers: response.headers, body: decoded.toString("utf8") });
        } catch (error) {
          fail(error instanceof Error ? error : new Error("Could not decode the page response"));
        }
      });
      response.on("error", fail);
    };

    const request = url.protocol === "https:"
      ? httpsRequest(requestOptions, onResponse)
      : httpRequest(requestOptions, onResponse);
    request.on("error", fail);
    requestTimer = setTimeout(() => request.destroy(new Error("Page request timed out")), REQUEST_TIMEOUT_MS);
    request.setTimeout(REQUEST_TIMEOUT_MS, () => request.destroy(new Error("Page request timed out")));
    request.end();
  });
}

async function fetchPublicHtml(startUrl: URL): Promise<{ fetchedUrl: URL; html: string }> {
  let currentUrl = startUrl;
  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
    const pinned = await resolvePublicAddress(currentUrl.hostname);
    const response = await requestHtml(currentUrl, pinned);
    if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
      if (redirects === MAX_REDIRECTS) {
        throw new CatalogInspectError("That page redirected too many times.", 422);
      }
      try {
        currentUrl = normalizePublicUrl(new URL(response.headers.location, currentUrl).toString());
      } catch (error) {
        if (error instanceof CatalogInspectError) throw error;
        throw new CatalogInspectError("That page has an invalid redirect.", 422);
      }
      continue;
    }

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw new CatalogInspectError("That page did not allow a preview.", 422);
    }
    const contentType = String(response.headers["content-type"] ?? "").toLowerCase();
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
      throw new CatalogInspectError("That link does not point to a readable web page.", 422);
    }
    return { fetchedUrl: currentUrl, html: response.body };
  }

  throw new CatalogInspectError("That page redirected too many times.", 422);
}

function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    const key = entity.toLowerCase();
    const named: Record<string, string> = {
      amp: "&",
      apos: "'",
      copy: "©",
      gt: ">",
      hellip: "…",
      ldquo: "“",
      lsquo: "‘",
      mdash: "—",
      nbsp: " ",
      ndash: "–",
      quot: '"',
      rdquo: "”",
      reg: "®",
      rsquo: "’",
      lt: "<",
      trade: "™",
    };
    if (key in named) return named[key];

    const codePoint = key.startsWith("#x")
      ? Number.parseInt(key.slice(2), 16)
      : key.startsWith("#")
        ? Number.parseInt(key.slice(1), 10)
        : Number.NaN;
    if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff) return match;
    try {
      return String.fromCodePoint(codePoint);
    } catch {
      return match;
    }
  });
}

function cleanText(value: string): string {
  return decodeEntities(value)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getAttribute(tag: string, name: string): string | null {
  const match = tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return match?.[1] ?? match?.[2] ?? match?.[3] ?? null;
}

function getMeta(html: string, names: string[]): string | null {
  const wanted = new Set(names.map((name) => name.toLowerCase()));
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const name = (getAttribute(tag, "property") ?? getAttribute(tag, "name") ?? getAttribute(tag, "itemprop") ?? "").toLowerCase();
    const content = getAttribute(tag, "content");
    if (wanted.has(name) && content) return cleanText(content);
  }
  return null;
}

function getTagText(html: string, tagName: string): string | null {
  const match = html.match(new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}\\s*>`, "i"));
  return match?.[1] ? cleanText(match[1]) : null;
}

function extractPageText(html: string): string {
  const contentRoot = html.match(/<(?:main|article)\b[^>]*>([\s\S]*?)<\/(?:main|article)\s*>/i)?.[1] ?? html;
  return cleanText(
    contentRoot
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(script|style|svg|noscript|nav|footer|aside)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " "),
  ).slice(0, MAX_PAGE_TEXT_CHARS);
}

type StructuredPageMetadata = { creators: string[]; places: string[]; keywords: string[] };

function entityNames(value: unknown): string[] {
  if (typeof value === "string") return [cleanText(value)];
  if (Array.isArray(value)) return value.flatMap(entityNames);
  if (!value || typeof value !== "object") return [];
  const record = value as Record<string, unknown>;
  const name = record.name ?? record.alternateName;
  if (typeof name === "string") return [cleanText(name)];
  if (name && typeof name === "object") return entityNames(name);
  return [];
}

function splitKeywords(value: string): string[] {
  return value.split(/[,;|]/).map((item) => cleanText(item)).filter(Boolean).slice(0, 40);
}

function extractStructuredMetadata(html: string): StructuredPageMetadata {
  const metadata: StructuredPageMetadata = { creators: [], places: [], keywords: [] };
  let visited = 0;
  const visit = (value: unknown, depth = 0) => {
    if (depth > 6 || visited > 700 || value == null) return;
    if (Array.isArray(value)) {
      for (const child of value.slice(0, 80)) visit(child, depth + 1);
      return;
    }
    if (typeof value !== "object") return;
    visited += 1;
    for (const [rawKey, child] of Object.entries(value as Record<string, unknown>)) {
      const key = rawKey.toLowerCase();
      if (["author", "creator", "accountableperson"].includes(key)) metadata.creators.push(...entityNames(child));
      if (["keywords", "about", "genre"].includes(key)) {
        if (typeof child === "string") metadata.keywords.push(...splitKeywords(child));
        else metadata.keywords.push(...entityNames(child));
      }
      if (["contentlocation", "locationcreated", "placename", "addresslocality", "addressregion", "addresscountry"].includes(key)) {
        metadata.places.push(...entityNames(child));
      }
      visit(child, depth + 1);
    }
  };

  const scripts = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)].slice(0, 5);
  for (const [, rawJson] of scripts) {
    if (rawJson.length > 150_000) continue;
    try {
      visit(JSON.parse(rawJson));
    } catch {
      continue;
    }
  }

  return {
    creators: [...new Set(metadata.creators.map((value) => value.trim()).filter(Boolean))].slice(0, 12),
    places: [...new Set(metadata.places.map((value) => value.trim()).filter(Boolean))].slice(0, 12),
    keywords: [...new Set(metadata.keywords.map((value) => value.trim()).filter(Boolean))].slice(0, 40),
  };
}

/** First thumbnail candidate (GIFs preferred) whose host resolves to a public address. */
async function pickPublicImage(html: string, pageUrl: URL): Promise<string | null> {
  for (const candidate of findImageCandidates(html, pageUrl).slice(0, 4)) {
    try {
      const url = normalizePublicUrl(candidate.url);
      await resolvePublicAddress(url.hostname);
      return url.toString();
    } catch {
      continue;
    }
  }
  return null;
}

/** Reads a page and returns its best thumbnail (GIFs preferred), for backfilling existing items. */
export async function inspectCatalogImage(urlInput: string): Promise<string | null> {
  const { fetchedUrl, html } = await fetchPublicHtml(normalizePublicUrl(urlInput));
  return pickPublicImage(html, fetchedUrl);
}

function boundFacetList(values: string[], maxItems: number, maxLength: number): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const raw of values) {
    const cleaned = raw.trim().slice(0, maxLength).trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= maxItems) break;
  }
  return result;
}

function boundYear(value: number | null, min: number, max: number): number | null {
  if (value == null || !Number.isInteger(value) || value < min || value > max) return null;
  return value;
}

export function boundInspectFacets(facets: CatalogFacetValues): CatalogFacetValues {
  let dateStart = boundYear(facets.dateStart, inspectCatalogLinkResponseDateStartMin, inspectCatalogLinkResponseDateStartMax);
  let dateEnd = boundYear(facets.dateEnd, inspectCatalogLinkResponseDateEndMin, inspectCatalogLinkResponseDateEndMax);
  if (dateStart != null && dateEnd != null && dateStart > dateEnd) {
    [dateStart, dateEnd] = [dateEnd, dateStart];
  }
  return {
    topics: boundFacetList(facets.topics, inspectCatalogLinkResponseTopicsMax, inspectCatalogLinkResponseTopicsItemMax),
    mediums: boundFacetList(facets.mediums, inspectCatalogLinkResponseMediumsMax, inspectCatalogLinkResponseMediumsItemMax),
    formats: boundFacetList(facets.formats, inspectCatalogLinkResponseFormatsMax, inspectCatalogLinkResponseFormatsItemMax),
    periods: boundFacetList(facets.periods, inspectCatalogLinkResponsePeriodsMax, inspectCatalogLinkResponsePeriodsItemMax),
    dateStart,
    dateEnd,
    places: boundFacetList(facets.places, inspectCatalogLinkResponsePlacesMax, inspectCatalogLinkResponsePlacesItemMax),
    creators: boundFacetList(facets.creators, inspectCatalogLinkResponseCreatorsMax, inspectCatalogLinkResponseCreatorsItemMax),
    sourceType: facets.sourceType?.trim().slice(0, inspectCatalogLinkResponseSourceTypeMax).trim() || null,
    collectionType: facets.collectionType?.trim().slice(0, inspectCatalogLinkResponseCollectionTypeMax).trim() || null,
  };
}

export function boundInspectTags(tags: string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const tag of tags) {
    if (
      tag.length < inspectCatalogLinkResponseTagsItemMin ||
      tag.length > inspectCatalogLinkResponseTagsItemMax ||
      !inspectCatalogLinkResponseTagsItemRegExp.test(tag) ||
      seen.has(tag)
    ) {
      continue;
    }
    seen.add(tag);
    result.push(tag);
    if (result.length >= inspectCatalogLinkResponseTagsMax) break;
  }
  return result;
}

export async function inspectCatalogLink(urlInput: string, categories: string[]): Promise<unknown> {
  const sourceUrl = normalizePublicUrl(urlInput);
  const { fetchedUrl, html } = await fetchPublicHtml(sourceUrl);
  const title =
    getMeta(html, ["og:title", "twitter:title"]) ??
    getTagText(html, "title") ??
    getTagText(html, "h1") ??
    fetchedUrl.hostname;
  const description = getMeta(html, ["og:description", "twitter:description", "description"]);
  const imageUrl = await pickPublicImage(html, fetchedUrl);

  const structured = extractStructuredMetadata(html);
  const metaAuthor = getMeta(html, ["author", "article:author", "dc.creator", "creator"]);
  const metaPlaces = [
    getMeta(html, ["geo.placename", "og:locality", "place:location:locality"]),
    getMeta(html, ["geo.region", "place:location:region"]),
  ].filter((value): value is string => Boolean(value));
  const metaKeywords = getMeta(html, ["keywords", "news_keywords"]);
  const signals = {
    sourceUrl: sourceUrl.toString(),
    title: title.slice(0, 300),
    description: description?.slice(0, inspectCatalogLinkResponseDescriptionMax) ?? null,
    pageText: extractPageText(html),
    keywords: [...splitKeywords(metaKeywords ?? ""), ...structured.keywords],
    creators: [...(metaAuthor ? [metaAuthor] : []), ...structured.creators],
    places: [...metaPlaces, ...structured.places],
  };

  const allowedCategories = [...new Set(categories)].filter(Boolean);
  if (!allowedCategories.length) {
    throw new CatalogInspectError("There are no catalog shelves available yet.", 502);
  }

  const category = inferCatalogCategory(signals, allowedCategories).slice(0, inspectCatalogLinkResponseCategoryMax);
  const facets = boundInspectFacets(inferCatalogFacets(signals, category));
  const preview = {
    sourceUrl: sourceUrl.toString(),
    title: title.slice(0, inspectCatalogLinkResponseTitleMax).trim() || fetchedUrl.hostname,
    description: description?.slice(0, inspectCatalogLinkResponseDescriptionMax) ?? null,
    imageUrl,
    category,
    ...facets,
    tags: boundInspectTags(tagsFromCatalogFacets(facets, category, sourceUrl.toString())),
  };

  return InspectCatalogLinkResponse.parse(preview);
}
