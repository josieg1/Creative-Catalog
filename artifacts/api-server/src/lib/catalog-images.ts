/**
 * Picks thumbnail candidates from a page's HTML, preferring animated GIFs.
 *
 * Order: GIFs named in share metadata, GIFs used on the page, then the page's
 * share image (og:image / twitter:image), then other large images on the page.
 * Icons, logos, tracking pixels, SVGs and tiny images are skipped.
 */

const MAX_PAGE_IMAGES = 60;
const MIN_DIMENSION = 120;
const MAX_CANDIDATES = 8;
const SKIP_NAME = /(?:^|[\/_.-])(logo|icon|favicon|sprite|avatar|badge|pixel|spacer|blank|tracking|emoji|loader|spinner|placeholder)(?:[\/_.-]|$)/i;

export type ImageCandidate = { url: string; isGif: boolean; from: "meta" | "page" };

function attribute(tag: string, name: string): string | null {
  const match = tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  const value = match?.[1] ?? match?.[2] ?? match?.[3];
  return value ? value.replace(/&amp;/g, "&").replace(/&#x2F;/gi, "/").replace(/&#47;/g, "/").trim() : null;
}

export function isGifUrl(url: string, declaredType?: string | null): boolean {
  if (declaredType && /image\/gif/i.test(declaredType)) return true;
  try {
    const parsed = new URL(url);
    if (/\.gif$/i.test(parsed.pathname)) return true;
    const format = parsed.searchParams.get("format") ?? parsed.searchParams.get("fm") ?? parsed.searchParams.get("ext");
    return format?.toLowerCase() === "gif";
  } catch {
    return false;
  }
}

function usable(raw: string | null, baseUrl: URL): string | null {
  if (!raw || raw.startsWith("data:")) return null;
  try {
    const url = new URL(raw, baseUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (/\.(svg|ico)$/i.test(url.pathname)) return null;
    if (SKIP_NAME.test(url.pathname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function tooSmall(tag: string): boolean {
  const width = Number(attribute(tag, "width"));
  const height = Number(attribute(tag, "height"));
  return (Number.isFinite(width) && width > 0 && width < MIN_DIMENSION)
    || (Number.isFinite(height) && height > 0 && height < MIN_DIMENSION);
}

function firstSrcsetUrl(srcset: string | null): string | null {
  return srcset?.split(",").map((part) => part.trim().split(/\s+/)[0]).find(Boolean) ?? null;
}

export function findImageCandidates(html: string, baseUrl: URL): ImageCandidate[] {
  const meta: ImageCandidate[] = [];
  let lastMetaImage: ImageCandidate | null = null;
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const name = (attribute(tag, "property") ?? attribute(tag, "name") ?? attribute(tag, "itemprop") ?? "").toLowerCase();
    const content = attribute(tag, "content");
    if (["og:image", "og:image:url", "og:image:secure_url", "twitter:image", "twitter:image:src", "image"].includes(name)) {
      const url = usable(content, baseUrl);
      lastMetaImage = url ? { url, isGif: isGifUrl(url), from: "meta" } : null;
      if (lastMetaImage) meta.push(lastMetaImage);
    } else if (name === "og:image:type" && lastMetaImage && content && /image\/gif/i.test(content)) {
      lastMetaImage.isGif = true;
    }
  }
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    if (/image_src/i.test(attribute(tag, "rel") ?? "")) {
      const url = usable(attribute(tag, "href"), baseUrl);
      if (url) meta.push({ url, isGif: isGifUrl(url), from: "meta" });
    }
  }

  const page: ImageCandidate[] = [];
  const imageTags = html.match(/<(?:img|source)\b[^>]*>/gi) ?? [];
  for (const tag of imageTags.slice(0, MAX_PAGE_IMAGES)) {
    if (tooSmall(tag)) continue;
    const declaredType = attribute(tag, "type");
    const raw = attribute(tag, "data-src")
      ?? attribute(tag, "data-original")
      ?? attribute(tag, "data-lazy-src")
      ?? attribute(tag, "src")
      ?? firstSrcsetUrl(attribute(tag, "data-srcset") ?? attribute(tag, "srcset"));
    const url = usable(raw, baseUrl);
    if (url) page.push({ url, isGif: isGifUrl(url, declaredType), from: "page" });
  }

  const ordered = [
    ...meta.filter((candidate) => candidate.isGif),
    ...page.filter((candidate) => candidate.isGif),
    ...meta.filter((candidate) => !candidate.isGif),
    ...page.filter((candidate) => !candidate.isGif),
  ];
  const seen = new Set<string>();
  return ordered.filter(({ url }) => (seen.has(url) ? false : (seen.add(url), true))).slice(0, MAX_CANDIDATES);
}
