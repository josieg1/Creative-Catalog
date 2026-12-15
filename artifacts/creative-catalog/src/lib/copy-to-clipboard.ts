export async function copyTextToClipboard(
  text: string,
  clipboard?: Pick<Clipboard, 'writeText'> | null,
): Promise<boolean> {
  try {
    const clipboardApi = clipboard === undefined
      ? (typeof navigator !== 'undefined' ? navigator.clipboard : undefined)
      : clipboard;
    if (!clipboardApi || typeof clipboardApi.writeText !== 'function') return false;
    await clipboardApi.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function formatArchiveCopyAnnouncement(title: string, copied: boolean): string {
  const label = title.trim();
  if (copied) {
    return label ? `Archive link copied for ${label}.` : 'Archive link copied.';
  }
  return label
    ? `Could not copy the archive link for ${label}. Check browser clipboard permissions and try again.`
    : 'Could not copy the archive link. Check browser clipboard permissions and try again.';
}
