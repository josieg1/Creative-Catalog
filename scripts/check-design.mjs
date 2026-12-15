#!/usr/bin/env node
/**
 * Fails when app or design-system code breaks the design system's hard rules.
 * Runs as part of `pnpm run typecheck`; on its own: `pnpm run check:design`.
 *
 * The rules (see artifacts/creative-catalog-design-system/docs/AGENTS.md):
 *  - colours come from tokens (CSS custom properties), never hard-coded hex/rgb/hsl
 *  - square geometry and instant states: no Tailwind rounded-*, shadow-*, transition,
 *    duration-*, ease-* or animate-* classes (the -none variants are fine)
 *  - icons are Streamline Pixel via <PixelIcon>, never lucide-react
 *  - fonts come from the font variables (var(--font-…) / var(--app-font-…))
 *  - spacing sits on the 4px grid: padding, margin, gap and offsets are multiples of 4px (1px and
 *    2px only for hairlines, the notch and nudges); no Tailwind half steps (p-1.5) or arbitrary
 *    px spacing (p-[13px]); width breakpoints are the window size classes (600, 840, 1200, 1600)
 *  - new UI uses design-system components or the app's own classes, not more of the
 *    scaffolded shadcn kit in artifacts/creative-catalog/src/components/ui
 *
 * A line that genuinely needs an exception can carry the comment `design-check-ignore`
 * with a reason, e.g. `// design-check-ignore: browser theme-color meta needs a literal`.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const app = "artifacts/creative-catalog/src";
const ds = "artifacts/creative-catalog-design-system/src";

/** shadcn scaffold modules the app already uses; anything else from that kit is new. */
const allowedScaffoldImports = new Set([
  "button", "dialog", "input", "label", "separator", "sheet", "skeleton", "textarea", "toast", "toaster", "toggle", "tooltip",
]);
/** Files allowed to import lucide-react (the preview's light/dark switch). */
const lucideAllowed = new Set([`${ds}/preview/DesignSystemBrowser.tsx`]);

const codeScopes = [
  { dir: app, skip: [`${app}/components/ui/`] },
  { dir: ds, skip: [`${ds}/generated/`] },
];
const cssFiles = [`${app}/app.css`, `${ds}/preview/catalog.css`, `${ds}/gui.css`, `${ds}/controls.css`, `${ds}/layout.css`];
/** The site's stylesheet only aliases design-system tokens: no colour values at all, even in custom properties. */
const aliasOnlyCss = new Set([`${app}/app.css`]);

const colour = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b(?![-\w])|\b(?:rgba?|hsla?)\(/;
const bannedClass = /^(?:[a-z0-9-]+:)*(rounded(?:-(?!none\b)[a-z0-9-]+)?|shadow(?:-(?!none\b)[a-z0-9-/[\].]+)?|transition(?:-[a-z]+)?|duration-\d+|ease-[a-z-]+|animate-(?!none\b)[a-z-]+)$/;

/** Properties whose lengths must sit on the 4px grid. */
const spacingProperty = /^(?:padding|margin|gap|row-gap|column-gap|inset|top|right|bottom|left|scroll-padding|scroll-margin)(?:-[a-z-]+)?$/;
/** Window size class edges: compact < 600, medium < 840, expanded < 1200, large < 1600. */
const windowClassEdges = new Set([599, 600, 839, 840, 1199, 1200, 1599, 1600]);
const offGrid = (px) => Math.abs(px) > 2 && Math.abs(px) % 4 !== 0;
/** Tailwind spacing classes with a half step (p-1.5 = 6px) or an arbitrary px/rem value (gap-[13px]). */
const offGridClass = /^(?:[a-z0-9-]+:)*-?(?:p|px|py|ps|pe|pt|pr|pb|pl|m|mx|my|ms|me|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y|inset|inset-x|inset-y|top|right|bottom|left)-(?:\d+\.5|\[-?[\d.]+(?:px|rem)\])$/;

const problems = [];
const report = (file, line, rule, text) => problems.push({ file, line, rule, text: text.trim().slice(0, 140) });

function walk(dir, out = []) {
  for (const name of readdirSync(join(root, dir))) {
    const path = `${dir}/${name}`;
    if (statSync(join(root, path)).isDirectory()) walk(path, out);
    else if (/\.(tsx?|jsx?)$/.test(name)) out.push(path);
  }
  return out;
}

const stringLiterals = /(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;

for (const { dir, skip } of codeScopes) {
  for (const file of walk(dir)) {
    if (skip.some((prefix) => file.startsWith(prefix))) continue;
    const lines = readFileSync(join(root, file), "utf8").split("\n");
    lines.forEach((line, index) => {
      if (line.includes("design-check-ignore")) return;
      const at = index + 1;
      if (/from\s+["']lucide-react["']/.test(line) && !lucideAllowed.has(file)) {
        report(file, at, "Use <PixelIcon> (Streamline Pixel), not lucide-react", line);
      }
      const scaffold = line.match(/from\s+["']@\/components\/ui\/([a-z-]+)["']/);
      if (scaffold && !allowedScaffoldImports.has(scaffold[1])) {
        report(file, at, `Build new UI from design-system components or app classes, not the shadcn kit (components/ui/${scaffold[1]})`, line);
      }
      for (const [, , body] of line.matchAll(stringLiterals)) {
        const anchor = /^#[\w-]*$/.test(body.trim()) && !/^#[0-9a-fA-F]{3,8}$/.test(body.trim()); // "#section-id"
        if (colour.test(body) && !anchor) report(file, at, "Hard-coded colour: use a token (CSS custom property)", line);
        for (const token of body.split(/\s+/)) {
          if (bannedClass.test(token)) report(file, at, `Class "${token}" breaks square geometry / instant states`, line);
          if (offGridClass.test(token)) report(file, at, `Class "${token}" is off the 4px grid: use a whole step (p-1 = 4px, p-2 = 8px, p-3 = 12px)`, line);
        }
      }
    });
  }
}

for (const file of cssFiles) {
  const lines = readFileSync(join(root, file), "utf8").split("\n");
  lines.forEach((line, index) => {
    if (line.includes("design-check-ignore")) return;
    const at = index + 1;
    for (const [, width] of line.matchAll(/\((?:min|max)-width:\s*(\d+)px\)/g)) {
      if (!windowClassEdges.has(Number(width))) report(file, at, `Breakpoint ${width}px: use a window size class edge (600, 840, 1200, 1600; max-width one less)`, line);
    }
    // Colours may only be set as custom-property values (the token layer).
    const declarations = line.replace(/\/\*.*?\*\//g, "").split(";");
    for (const declaration of declarations) {
      const [property, ...rest] = declaration.replace(/^[^{]*\{/, "").split(":");
      if (!rest.length) continue;
      const name = property.trim();
      const value = rest.join(":");
      if (!name.startsWith("--") && colour.test(value)) report(file, at, `Hard-coded colour in "${name}": use a token`, line);
      if (name.startsWith("--") && aliasOnlyCss.has(file) && colour.test(value.replace(/hsl\(var\(--[\w-]+\)\)/g, ""))) {
        report(file, at, `"${name}" sets its own colour: alias a design-system token instead, e.g. hsl(var(--foreground))`, line);
      }
      if (spacingProperty.test(name) && !/calc\(/.test(value)) {
        for (const [, length] of value.replace(/var\([^)]*\)/g, "").matchAll(/(-?\d*\.?\d+)px/g)) {
          if (offGrid(Number(length))) report(file, at, `"${name}: ${length}px" is off the 4px grid: use a multiple of 4 or a --space-* token`, line);
        }
      }
      if (name === "font-family" && !/var\(--|inherit|monospace/.test(value)) report(file, at, "font-family must use a font variable (var(--font-…))", line);
    }
  });
}

if (problems.length) {
  console.error(`Design check: ${problems.length} problem${problems.length === 1 ? "" : "s"}. Rules: artifacts/creative-catalog-design-system/docs/AGENTS.md\n`);
  for (const { file, line, rule, text } of problems) console.error(`${file.split("/").join(sep)}:${line}  ${rule}\n    ${text}`);
  process.exit(1);
}
console.log("Design check passed.");
