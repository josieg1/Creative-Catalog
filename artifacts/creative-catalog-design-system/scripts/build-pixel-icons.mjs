// Generates src/components/ui/pixel-icon.tsx.
// Most icons come from Streamline's "Pixel" free set (CC BY 4.0, attribution required) via
// @iconify-json/streamline-pixel. A few basics the free set lacks are drawn here on the same
// 21x21 pixel grid. To add an icon: map a name to a Streamline icon id in STREAMLINE (browse
// https://icon-sets.iconify.design/streamline-pixel/), or describe its pixels in CUSTOM,
// then run `pnpm icons`.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { icons } = JSON.parse(readFileSync(require.resolve("@iconify-json/streamline-pixel/icons.json"), "utf8"));
// Streamline draws pixel art at a pitch of 32/21 inside a 32-unit box (up to 21x21 pixels; some
// icons are offset by half a pixel on one axis).
// Every icon is converted to a bitmap on one shared 21x21 grid; output uses a 21-unit viewBox,
// so 21, 42 and 63 px render one icon pixel per screen pixel.
const GRID = 21;
const SRC_PITCH = 32 / 21;

const STREAMLINE = {
  search: "interface-essential-search-1",
  searchRemove: "interface-essential-search-remove",
  edit: "interface-essential-pencil-edit-2",
  bin: "interface-essential-bin",
  save: "interface-essential-floppy-disk",
  sliders: "interface-essential-setting-slide",
  list: "interface-essential-list",
  image: "photography-photo-image",
  cloudOff: "internet-network-cloud-off",
  refresh: "interface-essential-refresh",
  loading: "interface-essential-loading-circle-1",
  book: "content-files-open-book",
  bookmark: "interface-essential-bookmark",
  link: "interface-essential-hyperlink",
  notFound: "coding-apps-websites-404-error",
  info: "interface-essential-information-circle-1",
};

function line(x0, y0, x1, y1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  return Array.from({ length: n + 1 }, (_, i) => [x0 + Math.round((i * (x1 - x0)) / n), y0 + Math.round((i * (y1 - y0)) / n)]);
}
function squareOutline(x0, y0, x1, y1) {
  const cells = [];
  for (let x = x0 + 1; x < x1; x += 1) cells.push([x, y0], [x, y1]);
  for (let y = y0 + 1; y < y1; y += 1) cells.push([x0, y], [x1, y]);
  return cells; // corners left open for a softened pixel corner
}

const CUSTOM = {
  close: [...line(4, 4, 16, 16), ...line(16, 4, 4, 16)],
  plus: [...line(10, 3, 10, 17), ...line(3, 10, 17, 10)],
  check: [...line(3, 10, 7, 14), ...line(7, 14, 17, 4)],
  chevronDown: [...line(4, 7, 10, 13), ...line(10, 13, 16, 7)],
  chevronLeft: [...line(13, 4, 7, 10), ...line(7, 10, 13, 16)],
  chevronRight: [...line(7, 4, 13, 10), ...line(13, 10, 7, 16)],
  arrowLeft: [...line(4, 10, 17, 10), ...line(4, 10, 9, 5), ...line(4, 10, 9, 15)],
  arrowRight: [...line(3, 10, 16, 10), ...line(16, 10, 11, 5), ...line(16, 10, 11, 15)],
  arrowUpRight: [...line(4, 16, 16, 4), ...line(8, 4, 16, 4), ...line(16, 4, 16, 12)],
  grid: [...squareOutline(2, 2, 9, 9), ...squareOutline(11, 2, 18, 9), ...squareOutline(2, 11, 9, 18), ...squareOutline(11, 11, 18, 18)],
};

// Parse a rectilinear path (M/m/H/h/V/v/Z/z only) into closed polygons.
function pathPolygons(d) {
  const tokens = d.match(/[MmHhVvZz]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [];
  const polygons = [];
  let current = null;
  let x = 0;
  let y = 0;
  let start = [0, 0];
  let command = "";
  for (let i = 0; i < tokens.length; ) {
    if (/[A-Za-z]/.test(tokens[i])) command = tokens[i++];
    const next = () => Number(tokens[i++]);
    switch (command) {
      case "M": case "m": {
        const nx = next(); const ny = next();
        x = command === "m" ? x + nx : nx; y = command === "m" ? y + ny : ny;
        current = [[x, y]]; polygons.push(current); start = [x, y];
        command = command === "m" ? "l" : "L"; // implicit lineto after moveto is not used by this set
        break;
      }
      case "H": x = next(); current.push([x, y]); break;
      case "h": x += next(); current.push([x, y]); break;
      case "V": y = next(); current.push([x, y]); break;
      case "v": y += next(); current.push([x, y]); break;
      case "Z": case "z": [x, y] = start; command = ""; break;
      default: throw new Error(`Unsupported path command "${command}"`);
    }
  }
  return polygons;
}

// Non-zero winding test at a point, counting signed crossings of vertical edges.
function inside(polygons, px, py) {
  let winding = 0;
  for (const polygon of polygons) {
    for (let i = 0; i < polygon.length; i += 1) {
      const [x1, y1] = polygon[i];
      const [x2, y2] = polygon[(i + 1) % polygon.length];
      if (x1 !== x2 || x1 <= px) continue;
      if (y1 <= py && y2 > py) winding += 1;
      else if (y2 <= py && y1 > py) winding -= 1;
    }
  }
  return winding !== 0;
}

// Some Streamline icons are shifted half a pixel on one axis (to centre odd-width art), so each
// axis's grid offset is detected from the path's own coordinates before sampling.
function gridOrigin(values) {
  const candidates = [0, SRC_PITCH / 2];
  const error = (origin) => values.reduce((sum, value) => {
    const steps = (value - origin) / SRC_PITCH;
    return sum + Math.abs(steps - Math.round(steps));
  }, 0);
  return candidates.reduce((best, origin) => (error(origin) < error(best) ? origin : best));
}

function bitmapFromBody(body) {
  const raw = [...body.matchAll(/ d="([^"]+)"/g)].flatMap(([, d]) => pathPolygons(d));
  const points = raw.flat();
  const ox = gridOrigin(points.map(([x]) => x));
  const oy = gridOrigin(points.map(([, y]) => y));
  // Snap every vertex to whole grid pixels. Parts drawn on the other half-pixel offset move by
  // half a pixel as a unit, so their shape is preserved.
  const snap = (value, origin) => Math.floor((value - origin) / SRC_PITCH + 0.5 + 1e-6);
  const polygons = raw.map((polygon) => polygon.map(([x, y]) => [snap(x, ox), snap(y, oy)]));
  const cells = [];
  for (let row = 0; row <= GRID; row += 1) {
    for (let col = 0; col <= GRID; col += 1) {
      if (inside(polygons, col + 0.5, row + 0.5)) cells.push([col, row]);
    }
  }
  // Fit into the shared grid, nudging art that touches the far edge back by one pixel.
  const fit = (index) => {
    const values = cells.map((cell) => cell[index]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    if (max - min + 1 > GRID) throw new Error(`Icon art is larger than the ${GRID}-pixel grid`);
    return max >= GRID ? -(max - GRID + 1) : 0;
  };
  const dx = fit(0);
  const dy = fit(1);
  return cells.map(([x, y]) => [x + dx, y + dy]);
}

// Pixel-font emboldening: thicken each pixel one step to the right, unless that would
// close a one-pixel gap (keeps counters and details open).
function embolden(cells, passes = 1) {
  let set = new Set(cells.map(([x, y]) => `${x},${y}`));
  for (let pass = 0; pass < passes; pass += 1) {
    const next = new Set(set);
    for (const key of set) {
      const [x, y] = key.split(",").map(Number);
      if (x + 1 >= GRID || set.has(`${x + 1},${y}`)) continue;
      if (set.has(`${x + 2},${y}`)) continue;
      next.add(`${x + 1},${y}`);
    }
    set = next;
  }
  return [...set].map((key) => key.split(",").map(Number));
}

// Merge each row's pixels into runs and emit one compact path.
function cellsToPath(cells) {
  const rows = new Map();
  for (const [x, y] of cells) rows.set(y, [...(rows.get(y) ?? []), x]);
  let d = "";
  for (const [y, xs] of [...rows].sort((a, b) => a[0] - b[0])) {
    const sorted = [...new Set(xs)].sort((a, b) => a - b);
    for (let i = 0; i < sorted.length; ) {
      let j = i;
      while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j += 1;
      d += `M${sorted[i]} ${y}h${j - i + 1}v1h-${j - i + 1}z`;
      i = j + 1;
    }
  }
  return `<path fill="currentColor" d="${d}"/>`;
}

const bitmaps = {};
for (const [name, id] of Object.entries(STREAMLINE)) {
  if (!icons[id]) throw new Error(`Streamline Pixel has no icon "${id}"`);
  bitmaps[name] = bitmapFromBody(icons[id].body);
}
for (const [name, cells] of Object.entries(CUSTOM)) bitmaps[name] = cells.filter(([x, y]) => x < GRID && y < GRID);
const variants = {
  regular: (cells) => cells,
  bold: (cells) => embolden(cells, 1),
  heavy: (cells) => embolden(cells, 2),
};
const names = Object.keys(bitmaps).sort();

const source = `/* GENERATED by scripts/build-pixel-icons.mjs (pnpm icons) — do not edit by hand. */
// Pixel icons. Most come from Streamline's "Pixel" free set (https://www.streamlinehq.com/icons/pixel),
// licensed CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — credit "Icons by Streamline"
// wherever the icons are used. ${Object.keys(CUSTOM).join(", ")} are original glyphs drawn on
// the same 21x21 pixel grid to fill gaps in the free set.
import type { SVGProps } from 'react';

const ICONS = {
${names.map((name) => `  ${name}: { ${Object.entries(variants).map(([weight, make]) => `${weight}: ${JSON.stringify(cellsToPath(make(bitmaps[name])))}`).join(", ")} },`).join("\n")}
} as const;

export type PixelIconName = keyof typeof ICONS;
export const pixelIconNames = Object.keys(ICONS) as PixelIconName[];
/** Names of icons that come from Streamline (the rest are original). */
export const streamlineIconNames: readonly PixelIconName[] = ${JSON.stringify(Object.keys(STREAMLINE).sort())};

export type PixelIconWeight = 'regular' | 'bold' | 'heavy';

type PixelIconProps = Omit<SVGProps<SVGSVGElement>, 'children' | 'dangerouslySetInnerHTML'> & {
  name: PixelIconName;
  /** 'regular' is the source art; 'bold' (default) thickens lines by one pixel without closing gaps; 'heavy' by two. */
  weight?: PixelIconWeight;
  /** Size in px. Icons are 21x21 pixel art: 21 (default), 42 and 63 are pixel-exact. */
  size?: number;
  /** Accessible label. Omit for decorative icons next to visible text. */
  title?: string;
};

export function PixelIcon({ name, size = 21, weight = 'bold', title, className, ...rest }: PixelIconProps) {
  return (
    <svg
      viewBox="0 0 21 21"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={['pixel-icon', className].filter(Boolean).join(' ')}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
      {...rest}
      dangerouslySetInnerHTML={{ __html: ICONS[name][weight] }}
    />
  );
}

export default PixelIcon;
`;
writeFileSync(path.join(root, "src/components/ui/pixel-icon.tsx"), source);
console.log(`Generated src/components/ui/pixel-icon.tsx (${names.length} icons)`);
