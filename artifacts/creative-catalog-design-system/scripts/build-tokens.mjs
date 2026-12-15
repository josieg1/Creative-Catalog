/**
 * Generates the consumable web theme (src/index.css) and the portable token
 * object (src/generated/tokens.tsx) from tokens.json.
 *
 * tokens.json (DTCG) is the single source of truth. This runs on dev start and
 * on every tokens.json change (see vite.config.ts) and before build/typecheck
 * (see package.json). Do not edit the generated files by hand.
 *
 * - src/index.css        the design system's theme. The preview app imports it,
 *                        and consuming apps import this same file (web).
 * - src/generated/tokens.tsx  hex token object for mobile (Expo) and any other
 *                             platform, so web + mobile share one source.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const tokensPath = join(root, "tokens.json");
const templatePath = join(here, "theme-template.css");
const cssOut = join(root, "src", "index.css");
const tsOutDir = join(root, "src", "generated");
const indexHtmlPath = join(root, "index.html");
const faviconOut = join(root, "public", "favicon.svg");

/** Resolve a DTCG node's $value, following {alias} references. */
function resolveValue(node, tokens) {
  const raw = node?.$value;
  if (typeof raw === "string" && raw.startsWith("{") && raw.endsWith("}")) {
    const path = raw.slice(1, -1).split(".");
    let cur = tokens;
    for (const key of path) cur = cur?.[key];
    return resolveValue(cur, tokens);
  }
  return raw;
}

function hexToHslChannels(hex) {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) {
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  }
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let s = 0;
  let hue = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        hue = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        hue = (b - r) / d + 2;
        break;
      default:
        hue = (r - g) / d + 4;
    }
    hue /= 6;
  }
  const H = Math.round(hue * 360);
  const S = Math.round(s * 1000) / 10;
  const L = Math.round(l * 1000) / 10;
  return `${H} ${S}% ${L}%`;
}

const GENERIC_FONT_FAMILIES = new Set([
  "serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui",
  "ui-serif", "ui-sans-serif", "ui-monospace", "ui-rounded", "emoji", "math", "fangsong",
]);

// Quote family names so ones with digits or spaces (e.g. "Redaction 20") stay valid CSS.
function toFontStack(value) {
  const families = Array.isArray(value) ? value : String(value).split(",").map((name) => name.trim());
  return families
    .map((name) => (GENERIC_FONT_FAMILIES.has(name) || /^["']/.test(name) ? name : `"${name}"`))
    .join(", ");
}

function normalizeHex(hex) {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) {
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  }
  return `#${h}`;
}

/** Pick black or white text for best contrast on the given background hex. */
function contrastColor(hex) {
  const h = normalizeHex(hex).slice(1);
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return luminance > 0.5 ? "#000000" : "#ffffff";
}

/** First alphanumeric character of the design system's title, uppercased. */
function faviconLetter() {
  let title = "";
  try {
    const html = readFileSync(indexHtmlPath, "utf8");
    title = html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? "";
  } catch {
    title = "";
  }
  const match = title.match(/[A-Za-z0-9]/);
  return (match?.[0] ?? "D").toUpperCase();
}

function escapeXml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

const BOOK_FAVICON_PATHS = `    <path fill="currentColor" d="M28.95 8.38h1.53v18.29h-1.53Zm-3.04 18.29h3.04v1.52h-3.04Zm-3.05-1.53h3.05v1.53h-3.05Zm-4.57-1.52h4.57v1.52h-4.57ZM19.81 16h4.57v1.52h-4.57Zm0-4.57h4.57v1.52h-4.57Zm0-4.57h4.57v1.52h-4.57Zm-1.52-3.05h7.62v1.52h-7.62Zm0 9.14h1.52v1.53h-1.52Zm0-4.57h1.52v1.53h-1.52Zm-1.53-3.05h1.53v1.53h-1.53Zm-3.04 19.81h4.57v1.53h-4.57Zm0-19.81h1.52v1.53h-1.52ZM9.14 23.62h4.58v1.52H9.14Zm3.05-10.67h1.53v1.53h-1.53Zm0-4.57h1.53v1.53h-1.53ZM7.62 16h4.57v1.52H7.62Zm0-4.57h4.57v1.52H7.62Zm0-4.57h4.57v1.52H7.62ZM6.1 3.81h7.62v1.52H6.1Zm0 21.33h3.04v1.53H6.1Z"/>
    <path fill="currentColor" d="M13.72 20.57v-1.52H9.14v1.52H6.1V5.33H4.57v1.53H3.05v1.52h1.52v15.24h4.57V22.1h4.58v1.52h4.57V22.1h4.57v1.52h4.57V8.38h1.52V6.86h-1.52V5.33h-1.52v15.24h-3.05v-1.52h-4.57v1.52h-1.53V6.86h-1.52v13.71zm-10.67 6.1H6.1v1.52H3.05ZM1.52 8.38h1.53v18.29H1.52Z"/>`;

function buildFavicon(tokens) {
  const lightInk = normalizeHex(resolveValue(tokens.color.light.foreground, tokens));
  const darkInk = normalizeHex(resolveValue(tokens.color.dark.foreground, tokens));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
  <style>
    .book { color: ${lightInk}; }
    @media (prefers-color-scheme: dark) {
      .book { color: ${darkInk}; }
    }
  </style>
  <g class="book">
${BOOK_FAVICON_PATHS}
  </g>
</svg>
`;
}

function colorEntries(scope, tokens) {
  const out = {};
  for (const [name, node] of Object.entries(tokens.color[scope])) {
    if (name.startsWith("$")) continue;
    out[name] = resolveValue(node, tokens);
  }
  return out;
}

function buildCss(tokens) {
  let css = readFileSync(templatePath, "utf8");
  const replacements = {};

  for (const scope of ["light", "dark"]) {
    for (const [name, hex] of Object.entries(colorEntries(scope, tokens))) {
      replacements[`__DS_${scope.toUpperCase()}_${name.toUpperCase()}__`] =
        hexToHslChannels(hex);
    }
  }

  replacements.__DS_FONT_SANS__ = toFontStack(
    resolveValue(tokens.typography.fontFamily.sans, tokens),
  );
  replacements.__DS_FONT_SERIF__ = toFontStack(
    resolveValue(tokens.typography.fontFamily.serif, tokens),
  );
  replacements.__DS_FONT_MONO__ = toFontStack(
    resolveValue(tokens.typography.fontFamily.mono, tokens),
  );
  replacements.__DS_FONT_DISPLAY__ = toFontStack(
    resolveValue(tokens.typography.fontFamily.display, tokens),
  );
  replacements.__DS_FONT_ACCENT__ = toFontStack(
    resolveValue(tokens.typography.fontFamily.accent, tokens),
  );
  replacements.__DS_FONT_TEXT__ = toFontStack(
    resolveValue(tokens.typography.fontFamily.text, tokens),
  );
  replacements.__DS_RADIUS__ = resolveValue(tokens.radius.base, tokens);
  replacements.__DS_SPACING__ = resolveValue(tokens.spacing.base, tokens);
  replacements["/* __DS_LAYOUT__ */"] = layoutCss(tokens);
  replacements["/* __DS_BREAKPOINTS__ */"] = breakpointCss(tokens);

  for (const [token, value] of Object.entries(replacements)) {
    css = css.split(token).join(value);
  }

  const leftover = css.match(/__DS_[A-Z0-9_]+__/g);
  if (leftover) {
    throw new Error(
      `tokens.json is missing values for: ${[...new Set(leftover)].join(", ")}`,
    );
  }
  return css;
}

/** Entries of a token group, without its $-prefixed metadata. */
const entries = (group) => Object.entries(group).filter(([key]) => !key.startsWith("$"));

/** Spacing scale, rhythm, window-class layout values, targets and density, as CSS. */
function layoutCss(tokens) {
  const v = (node) => resolveValue(node, tokens);
  const { layout, spacing } = tokens;
  const classes = entries(layout.windowClass);
  const perClass = ([, c]) =>
    `--window-margin: ${v(c.margin)}; --window-gutter: ${v(c.gutter)}; --pane-spacer: ${v(c.spacer)}; --pane-fixed: ${v(c.pane)};`;
  const root = [
    ...entries(spacing.scale).map(([key, node]) => `  --space-${key}: ${v(node)};`),
    ...entries(spacing.rhythm).map(([key, node]) => `  --space-${key}: ${v(node)};`),
    `  ${perClass(classes[0])}`,
    `  --pane-supporting: ${v(layout.supportingPane)};`,
    `  --content-max: ${v(layout.contentMax)};`,
    `  --measure: ${v(layout.measure)};`,
    `  --target-coarse: ${v(layout.target.coarse)};`,
    `  --target-fine: ${v(layout.target.fine)};`,
    `  --target-min: var(--target-fine);`,
    `  --density: 0;`,
    `  --density-step: ${v(layout.density.step)};`,
  ];
  const media = classes
    .slice(1)
    .map((entry) => `@media (min-width: ${v(entry[1].minWidth)}) {\n  :root { ${perClass(entry)} }\n}`);
  return [
    `:root {\n${root.join("\n")}\n}`,
    ...media,
    `@media (pointer: coarse) {\n  :root { --target-min: var(--target-coarse); }\n}`,
  ].join("\n");
}

/** Window-class breakpoints for Tailwind's responsive variants (sm: md: lg: xl:). */
function breakpointCss(tokens) {
  const names = ["sm", "md", "lg", "xl"];
  return entries(tokens.layout.windowClass)
    .slice(1)
    .map(([, c], index) => `  --breakpoint-${names[index]}: ${resolveValue(c.minWidth, tokens)};`)
    .join("\n");
}

function buildTs(tokens) {
  const portable = {
    color: {
      light: colorEntries("light", tokens),
      dark: colorEntries("dark", tokens),
    },
    fontFamily: {
      sans: resolveValue(tokens.typography.fontFamily.sans, tokens),
      serif: resolveValue(tokens.typography.fontFamily.serif, tokens),
      mono: resolveValue(tokens.typography.fontFamily.mono, tokens),
      display: resolveValue(tokens.typography.fontFamily.display, tokens),
      accent: resolveValue(tokens.typography.fontFamily.accent, tokens),
      text: resolveValue(tokens.typography.fontFamily.text, tokens),
    },
    radius: resolveValue(tokens.radius.base, tokens),
    spacing: resolveValue(tokens.spacing.base, tokens),
    space: Object.fromEntries(entries(tokens.spacing.scale).map(([key, node]) => [key, resolveValue(node, tokens)])),
    rhythm: Object.fromEntries(entries(tokens.spacing.rhythm).map(([key, node]) => [key, resolveValue(node, tokens)])),
    windowClass: Object.fromEntries(entries(tokens.layout.windowClass).map(([name, c]) => [name, Object.fromEntries(entries(c).map(([key, node]) => [key, resolveValue(node, tokens)]))])),
    target: { coarse: resolveValue(tokens.layout.target.coarse, tokens), fine: resolveValue(tokens.layout.target.fine, tokens) },
  };
  return `/* GENERATED FROM tokens.json -- DO NOT EDIT. Run scripts/build-tokens.mjs. */
// Portable design tokens (colors as hex). Web consumes the theme via
// src/index.css; mobile (Expo) and any other platform import this object so the
// whole product shares one source of truth.
export const tokens = ${JSON.stringify(portable, null, 2)} as const;

export type Tokens = typeof tokens;
export default tokens;
`;
}

export function buildTokens() {
  const tokens = JSON.parse(readFileSync(tokensPath, "utf8"));
  writeFileSync(cssOut, buildCss(tokens));
  mkdirSync(tsOutDir, { recursive: true });
  writeFileSync(join(tsOutDir, "tokens.tsx"), buildTs(tokens));
  mkdirSync(dirname(faviconOut), { recursive: true });
  writeFileSync(faviconOut, buildFavicon(tokens));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  buildTokens();
  process.stdout.write(
    "Generated src/index.css, src/generated/tokens.tsx, and public/favicon.svg\n",
  );
}
