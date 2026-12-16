/**
 * Category icons: each Creative Catalog shelf and shelf group is paired with one icon from the
 * Streamline Pixel library. This is the single source for those pairings; the app's sidebar,
 * headings, listing pills and item pages all read it, and the style guide shows it.
 *
 * Built-in shelves use the pairings below. Owner-created shelves pass their stored `iconId`, which
 * resolves against the full pixel library; shelves without either pairing use their group's icon.
 */
import { useEffect, useState, type SVGProps } from 'react';
import { PixelIcon } from './pixel-icon';
import { loadPixelIconLibrary } from './pixel-icon-library';
import {
  pxBusinessProdectDiamond, pxComputersDevicesElectronicsVintageMac, pxContentFilesArchiveBooks1,
  pxContentFilesFolderOpen, pxContentFilesNewspaper, pxContentFilesPencilBrush, pxContentFilesStickyNotepad1,
  pxContentFilesTypingMachine, pxDesignArtboardShapes, pxDesignColorPaintingPalette, pxDesignDrawingBoard,
  pxDesignMagicWand, pxDesignVectorsPenNewAnchor, pxEmailEnvelope, pxEntertainmentEventsHobbiesFilmRoll,
  pxEntertainmentEventsHobbiesGameMachinesArcade1, pxEntertainmentEventsHobbiesTicket, pxFoodDrinkCoffeeCup,
  pxInterfaceEssentialFindText, pxInterfaceEssentialHammer1, pxInterfaceEssentialLightBulb,
  pxInterfaceEssentialPieChartPollReport1, pxInterfaceEssentialPrint, pxInterfaceEssentialSpeakerAnnounce,
  pxInterfaceEssentialStopSign1, pxInterfaceEssentialTextFormat1, pxInterfaceEssentialViewEye,
  pxInterfaceEssentialWifiFeed, pxInterfaceEssentialWrench1, pxInternetNetworkWww, pxMusicVinylRecord,
  pxPhotographyCamera1, pxPhotographyFramePicture, pxRealEstateBuilding1, pxRealEstateBuildingHouse,
  pxShoppingShippingBag1, pxShoppingShippingBox, pxTransportationBicycle, pxTransportationVintageTrain,
  pxVideoMoviesPlay, pxVideoMoviesSetEquipment, pxVideoMoviesVintageTv1,
} from './pixel-icons';

/** Shelf groups, by group id. */
export const groupIcons: Record<string, string> = {
  'print-paper': pxInterfaceEssentialPrint,
  'design-type': pxDesignColorPaintingPalette,
  'screen-motion': pxVideoMoviesVintageTv1,
  'art-space-stage': pxDesignDrawingBoard,
  'culture-everyday-life': pxFoodDrinkCoffeeCup,
  'tools-directories': pxInterfaceEssentialWrench1,
  other: pxContentFilesFolderOpen,
};

/** Shelves, by shelf name, listed by group. */
export const shelfIcons: Record<string, string> = {
  // Print & Paper
  'Advertising & Magazines': pxInterfaceEssentialSpeakerAnnounce,
  'Cards & Stationery': pxEmailEnvelope,
  'Editorial & Print': pxContentFilesNewspaper,
  Ephemera: pxEntertainmentEventsHobbiesTicket,
  Packaging: pxShoppingShippingBox,
  Posters: pxPhotographyFramePicture,
  Signs: pxInterfaceEssentialStopSign1,
  // Design & Type
  'Graphic Design': pxDesignVectorsPenNewAnchor,
  Typography: pxInterfaceEssentialTextFormat1,
  'Font Foundries': pxContentFilesTypingMachine,
  'Illustration & Collage': pxContentFilesPencilBrush,
  'Patterns & Motifs': pxDesignArtboardShapes,
  'Data & Diagrams': pxInterfaceEssentialPieChartPollReport1,
  // Screen & Motion
  'Moving Image': pxEntertainmentEventsHobbiesFilmRoll,
  'Motion Design': pxVideoMoviesPlay,
  'Motion Type Search': pxInterfaceEssentialFindText,
  'Digital Interfaces': pxComputersDevicesElectronicsVintageMac,
  'Website Inspiration': pxInternetNetworkWww,
  // Art, Space & Stage
  Exhibitions: pxInterfaceEssentialViewEye,
  'Collectible Artworks': pxBusinessProdectDiamond,
  'Light Installations': pxInterfaceEssentialLightBulb,
  'Live Visuals & Stage Design': pxVideoMoviesSetEquipment,
  'Architecture & Interiors': pxRealEstateBuilding1,
  // Culture & Everyday Life
  Photography: pxPhotographyCamera1,
  Fashion: pxShoppingShippingBag1,
  Music: pxMusicVinylRecord,
  'Games, Toys & Kids': pxEntertainmentEventsHobbiesGameMachinesArcade1,
  'Sports & Movement': pxTransportationBicycle,
  'Travel & Transit': pxTransportationVintageTrain,
  // Tools & Directories
  Tools: pxInterfaceEssentialHammer1,
  'Creative Tools': pxDesignMagicWand,
  'Moodboards/Directories': pxContentFilesStickyNotepad1,
  Studios: pxRealEstateBuildingHouse,
  'Blog Roll': pxInterfaceEssentialWifiFeed,
  Compilations: pxContentFilesArchiveBooks1,
};

/** The icon for a shelf: its own pairing, else its group's, else "other". */
export function categoryIcon(shelf?: string | null, groupId?: string | null): string {
  return (shelf ? shelfIcons[shelf] : undefined) ?? (groupId ? groupIcons[groupId] : undefined) ?? groupIcons.other;
}

type CategoryIconProps = Omit<SVGProps<SVGSVGElement>, 'children' | 'dangerouslySetInnerHTML' | 'name'> & {
  /** Shelf name (category). */
  shelf?: string | null;
  /** Group id, used for the group's own icon and as the shelf fallback. */
  groupId?: string | null;
  size?: number | string;
  title?: string;
  /** Pixel library identifier for an owner-created shelf. */
  iconId?: string | null;
};

/** A shelf's or group's pixel icon. Decorative unless given a title. */
export function CategoryIcon({ shelf, groupId, iconId, className, ...rest }: CategoryIconProps) {
  const [customIcon, setCustomIcon] = useState<string>();
  useEffect(() => {
    let active = true;
    if (!iconId) {
      setCustomIcon(undefined);
      return () => { active = false; };
    }
    void loadPixelIconLibrary()
      .then((icons) => {
        if (active) setCustomIcon(icons.find((icon) => icon.id === iconId)?.body);
      })
      .catch(() => {
        if (active) setCustomIcon(undefined);
      });
    return () => { active = false; };
  }, [iconId]);
  return <PixelIcon icon={customIcon ?? categoryIcon(shelf, groupId)} className={['category-icon', className].filter(Boolean).join(' ')} {...rest} />;
}

export default CategoryIcon;
