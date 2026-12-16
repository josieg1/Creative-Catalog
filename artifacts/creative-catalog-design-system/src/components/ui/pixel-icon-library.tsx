/** Load the full Streamline Pixel library only when an icon chooser or custom shelf needs it. */
export type PixelLibraryIcon = {
  id: string;
  exportName: string;
  body: string;
};

let libraryPromise: Promise<PixelLibraryIcon[]> | undefined;

export function loadPixelIconLibrary(): Promise<PixelLibraryIcon[]> {
  libraryPromise ??= import("./pixel-icons").then((library) =>
    (Object.entries(library) as Array<[string, unknown]>)
      .filter((entry): entry is [string, string] => entry[0].startsWith("px") && typeof entry[1] === "string")
      .map(([exportName, body]) => ({
        exportName,
        body,
        id: exportName.slice(2)
          .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
          .replace(/([A-Za-z])([0-9])/g, "$1-$2")
          .toLowerCase(),
      }))
      .sort((a, b) => a.id.localeCompare(b.id)),
  );
  return libraryPromise;
}
