/* GENERATED FROM tokens.json -- DO NOT EDIT. Run scripts/build-tokens.mjs. */
// Portable design tokens (colors as hex). Web consumes the theme via
// src/index.css; mobile (Expo) and any other platform import this object so the
// whole product shares one source of truth.
export const tokens = {
  "color": {
    "light": {
      "background": "#ffffff",
      "foreground": "#111111",
      "card": "#ffffff",
      "cardForeground": "#111111",
      "popover": "#ffffff",
      "popoverForeground": "#111111",
      "primary": "#111111",
      "primaryForeground": "#ffffff",
      "secondary": "#f1f1f1",
      "secondaryForeground": "#111111",
      "muted": "#f5f5f5",
      "mutedForeground": "#505050",
      "accent": "#414141",
      "accentForeground": "#ffffff",
      "destructive": "#414141",
      "destructiveForeground": "#ffffff",
      "border": "#d4d4d4",
      "input": "#757575",
      "ring": "#111111",
      "chart1": "#111111",
      "chart2": "#333333",
      "chart3": "#555555",
      "chart4": "#777777",
      "chart5": "#909090",
      "sidebar": "#f7f7f7",
      "sidebarForeground": "#111111",
      "sidebarBorder": "#d4d4d4",
      "sidebarPrimary": "#111111",
      "sidebarPrimaryForeground": "#ffffff",
      "sidebarAccent": "#eaeaea",
      "sidebarAccentForeground": "#111111",
      "sidebarRing": "#111111"
    },
    "dark": {
      "background": "#000000",
      "foreground": "#f5f5f5",
      "card": "#101010",
      "cardForeground": "#f5f5f5",
      "popover": "#171717",
      "popoverForeground": "#f5f5f5",
      "primary": "#f5f5f5",
      "primaryForeground": "#000000",
      "secondary": "#252525",
      "secondaryForeground": "#f5f5f5",
      "muted": "#181818",
      "mutedForeground": "#c2c2c2",
      "accent": "#d0d0d0",
      "accentForeground": "#000000",
      "destructive": "#dedede",
      "destructiveForeground": "#000000",
      "border": "#333333",
      "input": "#7a7a7a",
      "ring": "#ffffff",
      "chart1": "#f5f5f5",
      "chart2": "#d0d0d0",
      "chart3": "#aaaaaa",
      "chart4": "#858585",
      "chart5": "#666666",
      "sidebar": "#050505",
      "sidebarForeground": "#f5f5f5",
      "sidebarBorder": "#303030",
      "sidebarPrimary": "#f5f5f5",
      "sidebarPrimaryForeground": "#000000",
      "sidebarAccent": "#1f1f1f",
      "sidebarAccentForeground": "#f5f5f5",
      "sidebarRing": "#ffffff"
    }
  },
  "fontFamily": {
    "sans": [
      "Red Hat Display",
      "system-ui",
      "sans-serif"
    ],
    "serif": [
      "Redaction 20",
      "Georgia",
      "serif"
    ],
    "mono": [
      "Red Hat Mono",
      "ui-monospace",
      "monospace"
    ],
    "display": [
      "Redaction 20",
      "Georgia",
      "serif"
    ],
    "accent": [
      "Redaction 70",
      "Georgia",
      "serif"
    ],
    "text": [
      "Red Hat Text",
      "system-ui",
      "sans-serif"
    ]
  },
  "radius": "0rem",
  "spacing": "0.25rem",
  "space": {
    "0": "0px",
    "1": "4px",
    "2": "8px",
    "3": "12px",
    "4": "16px",
    "5": "20px",
    "6": "24px",
    "8": "32px",
    "10": "40px",
    "12": "48px",
    "16": "64px",
    "20": "80px",
    "24": "96px"
  },
  "rhythm": {
    "tight": "4px",
    "related": "8px",
    "group": "16px",
    "inset": "24px",
    "section": "32px",
    "region": "64px"
  },
  "windowClass": {
    "compact": {
      "minWidth": "0px",
      "margin": "16px",
      "gutter": "8px",
      "spacer": "16px",
      "pane": "304px"
    },
    "medium": {
      "minWidth": "600px",
      "margin": "24px",
      "gutter": "16px",
      "spacer": "24px",
      "pane": "304px"
    },
    "expanded": {
      "minWidth": "840px",
      "margin": "24px",
      "gutter": "16px",
      "spacer": "24px",
      "pane": "304px"
    },
    "large": {
      "minWidth": "1200px",
      "margin": "24px",
      "gutter": "16px",
      "spacer": "24px",
      "pane": "304px"
    },
    "extraLarge": {
      "minWidth": "1600px",
      "margin": "32px",
      "gutter": "24px",
      "spacer": "24px",
      "pane": "304px"
    }
  },
  "target": {
    "coarse": "48px",
    "fine": "24px"
  }
} as const;

export type Tokens = typeof tokens;
export default tokens;
