import { lazy, type ComponentType } from 'react';
import { BaselineGridDemo, SpacingDemo, TargetsDensityDemo, WindowClassesDemo } from './demos/spacing';
import {
  BrandPage,
  ColorsPage,
  FontsPage,
  LayoutPage,
  OverviewPage,
} from './foundations';

function lazyPage(load: () => Promise<ComponentType>) {
  return lazy(async () => ({ default: await load() }));
}

const PixelIconLibraryDemo = lazyPage(() => import('./demos/pixel-icon-library').then(({ PixelIconLibraryDemo }) => PixelIconLibraryDemo));
const CategoryIconsDemo = lazyPage(() => import('./demos/category-icons').then(({ CategoryIconsDemo }) => CategoryIconsDemo));
const GuiDesktopDemo = lazyPage(() => import('./demos/gui-desktop').then(({ GuiDesktopDemo }) => GuiDesktopDemo));
const GuiWindowsDemo = lazyPage(() => import('./demos/gui-components').then(({ GuiWindowsDemo }) => GuiWindowsDemo));
const GuiMenusDemo = lazyPage(() => import('./demos/gui-components').then(({ GuiMenusDemo }) => GuiMenusDemo));
const GuiControlsDemo = lazyPage(() => import('./demos/gui-components').then(({ GuiControlsDemo }) => GuiControlsDemo));
const GuiAlertsDemo = lazyPage(() => import('./demos/gui-components').then(({ GuiAlertsDemo }) => GuiAlertsDemo));
const GuiStatesDemo = lazyPage(() => import('./demos/gui-components').then(({ GuiStatesDemo }) => GuiStatesDemo));
const ChoiceButtonsDemo = lazyPage(() => import('./demos/controls').then(({ ChoiceButtonsDemo }) => ChoiceButtonsDemo));
const TabsDemo = lazyPage(() => import('./demos/controls').then(({ TabsDemo }) => TabsDemo));
const ChecksDemo = lazyPage(() => import('./demos/controls').then(({ ChecksDemo }) => ChecksDemo));
const MenusDemo = lazyPage(() => import('./demos/controls').then(({ MenusDemo }) => MenusDemo));
const SheetsDemo = lazyPage(() => import('./demos/controls').then(({ SheetsDemo }) => SheetsDemo));
const PatternsDemo = lazyPage(() => import('./demos/controls').then(({ PatternsDemo }) => PatternsDemo));
const ButtonDemo = lazyPage(() => import('./demos/button').then(({ ButtonDemo }) => ButtonDemo));
const TextFieldDemo = lazyPage(() => import('./demos/text-field').then(({ TextFieldDemo }) => TextFieldDemo));
const TagsDemo = lazyPage(() => import('./demos/tags').then(({ TagsDemo }) => TagsDemo));
const ResourceCardDemo = lazyPage(() => import('./demos/resource-card').then(({ ResourceCardDemo }) => ResourceCardDemo));
const SearchFiltersDemo = lazyPage(() => import('./demos/search-filters').then(({ SearchFiltersDemo }) => SearchFiltersDemo));
const ResourceDetailsDemo = lazyPage(() => import('./demos/resource-details').then(({ ResourceDetailsDemo }) => ResourceDetailsDemo));
const ContributionFormDemo = lazyPage(() => import('./demos/contribution-form').then(({ ContributionFormDemo }) => ContributionFormDemo));
const MetadataFacetsDemo = lazyPage(() => import('./demos/metadata-facets').then(({ MetadataFacetsDemo }) => MetadataFacetsDemo));
const EditFormDemo = lazyPage(() => import('./demos/edit-form').then(({ EditFormDemo }) => EditFormDemo));
const DialogDemo = lazyPage(() => import('./demos/dialog').then(({ DialogDemo }) => DialogDemo));
const LinkCaptureDemo = lazyPage(() => import('./demos/link-capture').then(({ LinkCaptureDemo }) => LinkCaptureDemo));
const FeedbackStatesDemo = lazyPage(() => import('./demos/feedback-states').then(({ FeedbackStatesDemo }) => FeedbackStatesDemo));
const PixelIconDemo = lazyPage(() => import('./demos/pixel-icon').then(({ PixelIconDemo }) => PixelIconDemo));
const PaginationDemo = lazyPage(() => import('./demos/pagination').then(({ PaginationDemo }) => PaginationDemo));

export type PreviewEntry = {
  id: string;
  name: string;
  description: string;
  Page: ComponentType;
};

export type NavGroup = {
  name: string;
  entries: PreviewEntry[];
};

export const DESIGN_SYSTEM = {
  title: 'Creative Catalog Design System',
  description: 'Minimal grayscale foundations and source-backed patterns for browsing and sharing visual archives.',
} as const;

export const OVERVIEW_ENTRY: PreviewEntry = {
  id: 'overview',
  name: 'Overview',
  description: 'The visual foundations and catalog patterns that shape this system.',
  Page: OverviewPage,
};

export const NAV_GROUPS: NavGroup[] = [
  {
    name: 'Brand',
    entries: [{
      id: 'brand-wordmark',
      name: 'Wordmark',
      description: 'The Creative Catalog header wordmark; no standalone logo asset was supplied.',
      Page: BrandPage,
    }],
  },
  {
    name: 'Colors',
    entries: [{
      id: 'color-roles',
      name: 'Color roles',
      description: 'White and black foundations with accessible grayscale semantic roles.',
      Page: ColorsPage,
    }],
  },
  {
    name: 'Fonts',
    entries: [{
      id: 'type-scale',
      name: 'Type system',
      description: 'Editorial display, readable interface text, and precise metadata.',
      Page: FontsPage,
    }],
  },
  {
    name: 'Icons',
    entries: [{
      id: 'pixel-icons',
      name: 'Pixel icons',
      description: 'Streamline Pixel icons (CC BY 4.0), unmodified, with responsive CSS sizing.',
      Page: PixelIconDemo,
    }, {
      id: 'pixel-icon-library',
      name: 'Pixel icon library',
      description: 'All 662 Streamline Pixel icons, searchable, with how to import each one.',
      Page: PixelIconLibraryDemo,
    }, {
      id: 'category-icons',
      name: 'Category icons',
      description: 'The pixel icon paired with every shelf and shelf group.',
      Page: CategoryIconsDemo,
    }],
  },
  {
    name: 'Desktop GUI',
    entries: [
      { id: 'gui-desktop', name: 'Desktop', description: 'A working desktop scene: shelf icons, windows, a property sheet, menus and an alert.', Page: GuiDesktopDemo },
      { id: 'gui-windows', name: 'Windows', description: 'Title tabs, close, zoom and collapse boxes; front and back windows.', Page: GuiWindowsDemo },
      { id: 'gui-menus', name: 'Menus', description: 'Menu bar, pull-down and pop-up menus with pointer and keyboard control.', Page: GuiMenusDemo },
      { id: 'gui-controls', name: 'Controls and sheets', description: 'Property sheets, choice buttons, tabs, fields, checkboxes, radios and buttons.', Page: GuiControlsDemo },
      { id: 'gui-alerts', name: 'Alerts and scrolling', description: 'System 7 alerts and dithered scroll bars.', Page: GuiAlertsDemo },
      { id: 'gui-states', name: 'Interaction states', description: 'How the desktop layer reacts: press, selection, focus, default, unavailable.', Page: GuiStatesDemo },
    ],
  },
  {
    name: 'Layout',
    entries: [{
      id: 'spacing',
      name: '8pt grid and spacing',
      description: 'Three cooperating grids (12-column, 24px baseline, 8pt spacing), element sizing, and rhythm tokens.',
      Page: SpacingDemo,
    }, {
      id: 'window-classes',
      name: '12-column grid and panes',
      description: 'Responsive 4 / 8 / 12-column layout grid, Material 3 window classes, margins, gutters, and panes.',
      Page: WindowClassesDemo,
    }, {
      id: 'baseline-grid',
      name: 'Baseline grid',
      description: '24px vertical typographic rhythm (16px body × 1.5 = 3×8pt) for reading flow across headings and copy.',
      Page: BaselineGridDemo,
    }, {
      id: 'targets-density',
      name: 'Targets and density',
      description: 'Minimum hit areas (48px on touch) and denser control heights for mouse-driven views.',
      Page: TargetsDensityDemo,
    }, {
      id: 'spacing-shape',
      name: 'Shape and states',
      description: 'Square, pixel-notched edges, fine rules and the ASCII interaction states.',
      Page: LayoutPage,
    }, {
      id: 'patterns',
      name: 'Patterns',
      description: 'Dither grays, the dotted rule and the one hard shadow.',
      Page: PatternsDemo,
    }],
  },
  {
    name: 'Actions',
    entries: [{
      id: 'button',
      name: 'Buttons',
      description: 'Pixel buttons: notched corners, instant inverted hover, stationary inner-frame press, bracketed text actions.',
      Page: ButtonDemo,
    }],
  },
  {
    name: 'Forms and inputs',
    entries: [
      { id: 'choice-buttons', name: 'Choice buttons', description: 'One or several of a set, the chosen ones filled black.', Page: ChoiceButtonsDemo },
      { id: 'tabs', name: 'Tabs', description: 'Property-sheet pages.', Page: TabsDemo },
      { id: 'checks', name: 'Checkboxes and radios', description: 'An X for checked; round radios.', Page: ChecksDemo },
      { id: 'menus', name: 'Pop-up menus and select', description: 'Menus that blink on choice; a select that shows its value.', Page: MenusDemo },
      { id: 'property-sheets', name: 'Property sheets', description: 'Labelled rows, group boxes, unavailable fields and the framed default action.', Page: SheetsDemo },
      {
        id: 'text-field',
        name: 'Text fields',
        description: 'Labeled fields for search, URLs, names, and descriptions.',
        Page: TextFieldDemo,
      },
      {
        id: 'contribution-form',
        name: 'Contribution form',
        description: 'An open invitation to add a new visual resource.',
        Page: ContributionFormDemo,
      },
      {
        id: 'metadata-facets',
        name: 'Structured metadata',
        description: 'Progressive disclosure for detailed catalog facets.',
        Page: MetadataFacetsDemo,
      },
      {
        id: 'edit-form',
        name: 'Edit resource',
        description: 'Inline resource editing with a review-before-apply pattern.',
        Page: EditFormDemo,
      },
    ],
  },
  {
    name: 'Discovery',
    entries: [
      {
        id: 'catalog-search-filters',
        name: 'Search and filters',
        description: 'Search, primary shelves, tag refinement, and result context.',
        Page: SearchFiltersDemo,
      },
      {
        id: 'pagination',
        name: 'Pagination',
        description: 'Previous and next actions with page context and boundaries.',
        Page: PaginationDemo,
      },
    ],
  },
  {
    name: 'Overlays',
    entries: [
      {
        id: 'dialog',
        name: 'Dialog',
        description: 'Accessible modal content with a visible trigger and close path.',
        Page: DialogDemo,
      },
      {
        id: 'link-capture',
        name: 'Link capture',
        description: 'Inspect, review, and confirm a new archive link.',
        Page: LinkCaptureDemo,
      },
    ],
  },
  {
    name: 'Content display',
    entries: [
      {
        id: 'tags',
        name: 'Tags',
        description: 'Grouped metadata tags in compact and selectable patterns.',
        Page: TagsDemo,
      },
      {
        id: 'resource-card',
        name: 'Resource cards',
        description: 'Image-first catalog results with metadata and a source link.',
        Page: ResourceCardDemo,
      },
      {
        id: 'resource-details',
        name: 'Resource details',
        description: 'Full image, descriptive metadata, facts, and actions.',
        Page: ResourceDetailsDemo,
      },
    ],
  },
  {
    name: 'Feedback',
    entries: [{
      id: 'feedback-states',
      name: 'Feedback states',
      description: 'Loading, empty, error, success, and pending states.',
      Page: FeedbackStatesDemo,
    }],
  },
];

export const ALL_ENTRIES: PreviewEntry[] = [
  OVERVIEW_ENTRY,
  ...NAV_GROUPS.flatMap((group) => group.entries),
];

const duplicateIds = ALL_ENTRIES.map((entry) => entry.id).filter(
  (id, index, ids) => ids.indexOf(id) !== index,
);
if (duplicateIds.length > 0) {
  throw new Error(`Duplicate preview page id(s): ${[...new Set(duplicateIds)].join(', ')}`);
}
