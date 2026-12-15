/**
 * Checks catalog archive URLs, separates confirmed missing pages from redirects,
 * anti-bot blocks, and transient errors, and looks for working replacements.
 */

export type LinkStatus =
  | "ok"
  | "redirected"
  | "confirmed_missing"
  | "blocked"
  | "transient";

export type ReplacementKind =
  | "https_upgrade"
  | "www_toggle"
  | "path_cleanup"
  | "site_root"
  | "wayback";

export type ReplacementConfidence = "high" | "review";

export interface ReplacementCandidate {
  url: string;
  kind: ReplacementKind;
  confidence: ReplacementConfidence;
  note: string;
}

export interface ProbeObservation {
  originalUrl: string;
  finalUrl: string;
  statusCode: number | null;
  statusChain: number[];
  headers: Record<string, string>;
  bodySnippet: string;
  errorCode?: string;
  errorMessage?: string;
}

export interface LinkCheckResult {
  originalUrl: string;
  finalUrl: string;
  status: LinkStatus;
  statusCode: number | null;
  statusChain: number[];
  reason: string;
  pageTitle: string | null;
}

export interface LinkAuditEntry {
  id: number;
  title: string;
  category: string;
  sourceUrl: string;
  check: LinkCheckResult;
  replacement: ReplacementCandidate | null;
}

const REQUEST_TIMEOUT_MS = 8_000;
const MAX_REDIRECTS = 6;
const MAX_SNIPPET_BYTES = 24_000;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const BOT_BLOCK_STATUSES = new Set([401, 403, 406, 429, 999]);
const CONFIRMED_MISSING_STATUSES = new Set([404, 410, 451]);
const TRANSIENT_STATUSES = new Set([408, 425, 500, 502, 503, 504, 520, 521, 522, 523, 524, 525, 526]);
const DNS_MISSING_CODES = new Set(["ENOTFOUND", "EAI_NONAME"]);

const BOT_CHALLENGE_PATTERNS = [
  /just a moment/i,
  /attention required!\s*\|\s*cloudflare/i,
  /cf-browser-verification/i,
  /cdn-cgi\/challenge-platform/i,
  /verify you are (?:a )?human/i,
  /please enable javascript and cookies/i,
  /access denied/i,
  /pardon our interruption/i,
  /datadome/i,
  /perimeterx/i,
  /px-captcha/i,
  /bot protection/i,
];

const SOFT_404_TITLE_PATTERNS = [
  /^\s*404\b/i,
  /\b404\s*(?:error|not\s+found|page\s+not\s+found)\b/i,
  /\bpage\s+(?:not\s+found|cannot\s+be\s+found|doesn['’]t\s+exist|no\s+longer\s+exists)\b/i,
  /\bnot\s+found\s*(?:\||—|-|:)\s*/i,
  /\b(?:channel|entry|file|item|resource|document)\s+not\s+found\b/i,
  /\bthis\s+page\s+(?:is\s+gone|was\s+removed|could\s+not\s+be\s+found)\b/i,
];

const SOFT_404_PATH_PATTERNS = [
  /\/404(?:\.html?)?\/?$/i,
  /\/not[-_]?found\/?$/i,
  /\/page[-_]?not[-_]?found\/?$/i,
];

export function extractHtmlTitle(html: string): string | null {
  const match = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  if (!match) return null;
  const cleaned = match[1]
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || null;
}

export function isBotChallenge(statusCode: number | null, headers: Record<string, string>, bodySnippet: string): boolean {
  const cfMitigated = (headers["cf-mitigated"] ?? "").toLowerCase();
  if (cfMitigated.includes("challenge")) return true;

  if (statusCode != null && BOT_BLOCK_STATUSES.has(statusCode)) return true;

  const server = (headers["server"] ?? "").toLowerCase();
  if (statusCode === 503 && server.includes("cloudflare")) return true;

  const title = extractHtmlTitle(bodySnippet) ?? "";
  if (BOT_CHALLENGE_PATTERNS.some((pattern) => pattern.test(title))) return true;
  if (
    (statusCode === 403 || statusCode === 429 || statusCode === 503) &&
    BOT_CHALLENGE_PATTERNS.some((pattern) => pattern.test(bodySnippet))
  ) {
    return true;
  }

  return false;
}

export function isSoft404(finalUrl: string, bodySnippet: string): boolean {
  try {
    const parsed = new URL(finalUrl);
    if (SOFT_404_PATH_PATTERNS.some((pattern) => pattern.test(parsed.pathname))) {
      return true;
    }
  } catch {
    // ignore malformed URL
  }
  const title = extractHtmlTitle(bodySnippet);
  if (title && SOFT_404_TITLE_PATTERNS.some((pattern) => pattern.test(title))) {
    return true;
  }
  return false;
}

function canonicalComparableUrl(raw: string): string {
  try {
    const url = new URL(raw);
    url.hash = "";
    const pathname = url.pathname === "/" ? "" : url.pathname.replace(/\/+$/, "");
    return `${url.protocol}//${url.hostname.toLowerCase()}${url.port ? `:${url.port}` : ""}${pathname}${url.search}`;
  } catch {
    return raw.trim();
  }
}

export function classifyLinkOutcome(obs: ProbeObservation): LinkCheckResult {
  const pageTitle = extractHtmlTitle(obs.bodySnippet);
  const base = {
    originalUrl: obs.originalUrl,
    finalUrl: obs.finalUrl,
    statusCode: obs.statusCode,
    statusChain: obs.statusChain,
    pageTitle,
  };

  if (obs.errorCode != null || obs.errorMessage) {
    const code = String(obs.errorCode ?? "").toUpperCase();
    if (DNS_MISSING_CODES.has(code)) {
      return {
        ...base,
        status: "confirmed_missing",
        reason: `DNS lookup failed (${code}) — domain does not resolve`,
      };
    }
    return {
      ...base,
      status: "transient",
      reason: obs.errorMessage
        ? `Network error (${code || "unknown"}): ${obs.errorMessage}`
        : `Network error (${code || "unknown"})`,
    };
  }

  if (isBotChallenge(obs.statusCode, obs.headers, obs.bodySnippet)) {
    return {
      ...base,
      status: "blocked",
      reason: obs.statusCode != null
        ? `Access denied / anti-bot response (HTTP ${obs.statusCode})`
        : "Anti-bot challenge detected",
    };
  }

  if (obs.statusCode != null && CONFIRMED_MISSING_STATUSES.has(obs.statusCode)) {
    return {
      ...base,
      status: "confirmed_missing",
      reason: `HTTP ${obs.statusCode}`,
    };
  }

  if (obs.statusCode != null && TRANSIENT_STATUSES.has(obs.statusCode)) {
    return {
      ...base,
      status: "transient",
      reason: `Transient server response (HTTP ${obs.statusCode})`,
    };
  }

  if (obs.statusCode != null && obs.statusCode >= 200 && obs.statusCode < 300) {
    if (isSoft404(obs.finalUrl, obs.bodySnippet)) {
      return {
        ...base,
        status: "confirmed_missing",
        reason: pageTitle ? `Soft 404 (HTTP ${obs.statusCode}, title: ${pageTitle})` : `Soft 404 (HTTP ${obs.statusCode})`,
      };
    }

    const redirected =
      obs.statusChain.length > 1 &&
      canonicalComparableUrl(obs.originalUrl) !== canonicalComparableUrl(obs.finalUrl);

    if (redirected) {
      return {
        ...base,
        status: "redirected",
        reason: `Redirected (${obs.statusChain.join(" -> ")})`,
      };
    }

    return {
      ...base,
      status: "ok",
      reason: `HTTP ${obs.statusCode}`,
    };
  }

  return {
    ...base,
    status: "transient",
    reason: obs.statusCode != null ? `Unexpected status (HTTP ${obs.statusCode})` : "No HTTP status received",
  };
}

export function buildReplacementCandidates(originalUrl: string): ReplacementCandidate[] {
  let parsed: URL;
  try {
    parsed = new URL(originalUrl);
  } catch {
    return [];
  }

  const seen = new Set<string>([canonicalComparableUrl(originalUrl)]);
  const candidates: ReplacementCandidate[] = [];
  const push = (url: string, kind: ReplacementKind, confidence: ReplacementConfidence, note: string) => {
    const key = canonicalComparableUrl(url);
    if (seen.has(key)) return;
    seen.add(key);
    candidates.push({ url, kind, confidence, note });
  };

  if (parsed.protocol === "http:") {
    const httpsUrl = new URL(parsed.toString());
    httpsUrl.protocol = "https:";
    push(httpsUrl.toString(), "https_upgrade", "high", "Upgraded http:// to https://");
  }

  const host = parsed.hostname.toLowerCase();
  if (host.startsWith("www.")) {
    const bare = new URL(parsed.toString());
    bare.protocol = "https:";
    bare.hostname = host.slice(4);
    push(bare.toString(), "www_toggle", "high", "Removed www. subdomain");
  } else if (host.split(".").length === 2) {
    const withWww = new URL(parsed.toString());
    withWww.protocol = "https:";
    withWww.hostname = `www.${host}`;
    push(withWww.toString(), "www_toggle", "high", "Added www. subdomain");
  }

  const cleanedPath = parsed.pathname
    .replace(/\/index\.(?:html?|php|asp|aspx)$/i, "/")
    .replace(/[.,);]+$/, "");
  if (cleanedPath !== parsed.pathname || parsed.search) {
    const cleaned = new URL(parsed.toString());
    cleaned.pathname = cleanedPath || "/";
    cleaned.search = "";
    push(cleaned.toString(), "path_cleanup", "high", "Cleaned trailing index/punctuation or query string");
  }

  if (parsed.pathname && parsed.pathname !== "/") {
    const root = new URL(parsed.toString());
    root.protocol = "https:";
    root.pathname = "/";
    root.search = "";
    root.hash = "";
    push(root.toString(), "site_root", "review", "Deep link 404s, but site root is live (verify new path before replacing)");
  }

  return candidates;
}

async function readSnippet(response: Response, maxBytes = MAX_SNIPPET_BYTES): Promise<string> {
  const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
  if (contentType && !contentType.includes("text/") && !contentType.includes("html") && !contentType.includes("xml") && !contentType.includes("json")) {
    try {
      await response.body?.cancel();
    } catch {
      // ignore cancel errors
    }
    return "";
  }
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (total < maxBytes) {
      const { value, done } = await reader.read();
      if (done || !value) break;
      chunks.push(value);
      total += value.byteLength;
    }
  } catch {
    // ignore truncated read errors
  } finally {
    try {
      await reader.cancel();
    } catch {
      // ignore cancel errors
    }
  }
  const merged = new Uint8Array(Math.min(total, maxBytes));
  let offset = 0;
  for (const chunk of chunks) {
    const remaining = merged.byteLength - offset;
    if (remaining <= 0) break;
    merged.set(chunk.subarray(0, remaining), offset);
    offset += Math.min(chunk.byteLength, remaining);
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(merged);
}

function extractErrorCode(error: unknown): { code?: string; message: string } {
  if (!(error instanceof Error)) return { message: String(error) };
  if (error.name === "AbortError") {
    return { code: "ETIMEDOUT", message: "Request timed out" };
  }
  const cause = (error as Error & { cause?: { code?: unknown; message?: string } }).cause;
  const rawCode = (error as Error & { code?: unknown }).code ?? cause?.code;
  const code = rawCode != null ? String(rawCode) : undefined;
  const message = cause?.message ?? error.message;
  return { code, message };
}

export async function probeCatalogUrl(
  originalUrl: string,
  options: { timeoutMs?: number; fetchImpl?: typeof fetch } = {},
): Promise<LinkCheckResult> {
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl ?? fetch;

  let currentUrl = originalUrl;
  const statusChain: number[] = [];
  const visited = new Set<string>();

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    if (visited.has(currentUrl)) {
      return classifyLinkOutcome({
        originalUrl,
        finalUrl: currentUrl,
        statusCode: null,
        statusChain,
        headers: {},
        bodySnippet: "",
        errorCode: "ELOOP",
        errorMessage: "Redirect loop detected",
      });
    }
    visited.add(currentUrl);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent": USER_AGENT,
          accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "accept-language": "en-US,en;q=0.9",
        },
      });
      statusChain.push(response.status);
      const headers: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        headers[key.toLowerCase()] = value;
      });

      if (response.status >= 300 && response.status < 400 && headers["location"]) {
        try {
          await response.body?.cancel();
        } catch {
          // ignore
        }
        try {
          currentUrl = new URL(headers["location"], currentUrl).toString();
        } catch {
          return classifyLinkOutcome({
            originalUrl,
            finalUrl: currentUrl,
            statusCode: response.status,
            statusChain,
            headers,
            bodySnippet: "",
            errorCode: "EINVALIDREDIRECT",
            errorMessage: `Malformed redirect target: ${headers["location"]}`,
          });
        }
        continue;
      }

      const bodySnippet = await readSnippet(response);
      return classifyLinkOutcome({
        originalUrl,
        finalUrl: currentUrl,
        statusCode: response.status,
        statusChain,
        headers,
        bodySnippet,
      });
    } catch (error) {
      const { code, message } = extractErrorCode(error);
      return classifyLinkOutcome({
        originalUrl,
        finalUrl: currentUrl,
        statusCode: null,
        statusChain,
        headers: {},
        bodySnippet: "",
        errorCode: code,
        errorMessage: message,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  return classifyLinkOutcome({
    originalUrl,
    finalUrl: currentUrl,
    statusCode: null,
    statusChain,
    headers: {},
    bodySnippet: "",
    errorCode: "EMAXREDIRECTS",
    errorMessage: `Exceeded ${MAX_REDIRECTS} redirects`,
  });
}

export async function lookupWaybackSnapshot(
  originalUrl: string,
  options: { timeoutMs?: number; fetchImpl?: typeof fetch } = {},
): Promise<ReplacementCandidate | null> {
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(
      `https://archive.org/wayback/available?url=${encodeURIComponent(originalUrl)}`,
      {
        signal: controller.signal,
        headers: { "user-agent": USER_AGENT, accept: "application/json" },
      },
    );
    if (!response.ok) return null;
    const data = (await response.json()) as {
      archived_snapshots?: {
        closest?: { available?: boolean; url?: string; status?: string; timestamp?: string };
      };
    };
    const closest = data.archived_snapshots?.closest;
    if (!closest?.available || !closest.url || (closest.status && !closest.status.startsWith("2"))) {
      return null;
    }
    const url = closest.url.replace(/^http:\/\//i, "https://");
    const dateLabel = closest.timestamp && closest.timestamp.length >= 8
      ? `${closest.timestamp.slice(0, 4)}-${closest.timestamp.slice(4, 6)}-${closest.timestamp.slice(6, 8)}`
      : "archived";
    return {
      url,
      kind: "wayback",
      confidence: "review",
      note: `Wayback Machine snapshot (${dateLabel})`,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function findWorkingReplacement(
  originalUrl: string,
  options: {
    timeoutMs?: number;
    fetchImpl?: typeof fetch;
    checkWayback?: boolean;
  } = {},
): Promise<ReplacementCandidate | null> {
  const candidates = buildReplacementCandidates(originalUrl);
  let fallbackCandidate: ReplacementCandidate | null = null;

  for (const candidate of candidates) {
    const result = await probeCatalogUrl(candidate.url, options);
    if (result.status === "ok" || result.status === "redirected") {
      const resolved: ReplacementCandidate = {
        ...candidate,
        url: result.finalUrl,
      };
      if (resolved.confidence === "high") return resolved;
      if (!fallbackCandidate) fallbackCandidate = resolved;
    }
  }

  if (options.checkWayback !== false) {
    const wayback = await lookupWaybackSnapshot(originalUrl, options);
    if (wayback) return wayback;
  }

  return fallbackCandidate;
}

export function formatLinkAuditMarkdown(entries: LinkAuditEntry[], generatedAt = new Date()): string {
  const ok = entries.filter((entry) => entry.check.status === "ok");
  const redirected = entries.filter((entry) => entry.check.status === "redirected");
  const blocked = entries.filter((entry) => entry.check.status === "blocked");
  const transient = entries.filter((entry) => entry.check.status === "transient");
  const confirmedMissing = entries.filter((entry) => entry.check.status === "confirmed_missing");

  const withHighReplacement = confirmedMissing.filter((entry) => entry.replacement?.confidence === "high");
  const withReviewReplacement = confirmedMissing.filter((entry) => entry.replacement?.confidence === "review");
  const withoutReplacement = confirmedMissing.filter((entry) => !entry.replacement);

  const lines: string[] = [
    "# Catalog Archive Link Audit",
    "",
    `Generated: ${generatedAt.toISOString()}`,
    `Checked: ${entries.length} catalog entries`,
    "",
    "## Summary",
    "",
    "| Category | Count | Action |",
    "| --- | ---: | --- |",
    `| Working (2xx) | ${ok.length} | None |`,
    `| Working redirects | ${redirected.length} | Optional canonical URL update |`,
    `| Anti-bot / access-denied (401/403/429/WAF) | ${blocked.length} | Not confirmed broken — do not remove |`,
    `| Transient errors (5xx/timeouts/network) | ${transient.length} | Retry later — do not remove |`,
    `| Confirmed missing with direct replacement | ${withHighReplacement.length} | Ready to apply via \`pnpm run links:check -- --apply\` |`,
    `| Confirmed missing with review lead (Wayback / site root) | ${withReviewReplacement.length} | Owner review recommended |`,
    `| Confirmed missing with no replacement | ${withoutReplacement.length} | Owner review before removal |`,
    "",
  ];

  lines.push("## 1. Confirmed missing — direct working replacements", "");
  if (!withHighReplacement.length) {
    lines.push("None found.", "");
  } else {
    for (const entry of withHighReplacement) {
      lines.push(
        `- **#${entry.id} ${entry.title}** (${entry.category})`,
        `  - Original: ${entry.sourceUrl} (${entry.check.reason})`,
        `  - Replacement: ${entry.replacement!.url} (${entry.replacement!.note})`,
      );
    }
    lines.push("");
  }

  lines.push("## 2. Confirmed missing — Wayback or site-root leads (needs owner review)", "");
  if (!withReviewReplacement.length) {
    lines.push("None found.", "");
  } else {
    for (const entry of withReviewReplacement) {
      lines.push(
        `- **#${entry.id} ${entry.title}** (${entry.category})`,
        `  - Original: ${entry.sourceUrl} (${entry.check.reason})`,
        `  - Candidate: ${entry.replacement!.url} (${entry.replacement!.note})`,
      );
    }
    lines.push("");
  }

  lines.push("## 3. Confirmed missing — no reliable replacement (owner review before removal)", "");
  if (!withoutReplacement.length) {
    lines.push("None found.", "");
  } else {
    for (const entry of withoutReplacement) {
      lines.push(
        `- **#${entry.id} ${entry.title}** (${entry.category})`,
        `  - Original: ${entry.sourceUrl} (${entry.check.reason})`,
      );
    }
    lines.push("");
  }

  lines.push("## 4. Working redirects (not broken)", "");
  if (!redirected.length) {
    lines.push("None found.", "");
  } else {
    for (const entry of redirected) {
      lines.push(
        `- **#${entry.id} ${entry.title}**: ${entry.sourceUrl} -> ${entry.check.finalUrl} (${entry.check.reason})`,
      );
    }
    lines.push("");
  }

  lines.push("## 5. Anti-bot / access-denied responses (not confirmed broken)", "");
  if (!blocked.length) {
    lines.push("None found.", "");
  } else {
    for (const entry of blocked) {
      lines.push(
        `- **#${entry.id} ${entry.title}**: ${entry.sourceUrl} (${entry.check.reason})`,
      );
    }
    lines.push("");
  }

  lines.push("## 6. Transient errors (retry later)", "");
  if (!transient.length) {
    lines.push("None found.", "");
  } else {
    for (const entry of transient) {
      lines.push(
        `- **#${entry.id} ${entry.title}**: ${entry.sourceUrl} (${entry.check.reason})`,
      );
    }
    lines.push("");
  }

  return lines.join("\n");
}
