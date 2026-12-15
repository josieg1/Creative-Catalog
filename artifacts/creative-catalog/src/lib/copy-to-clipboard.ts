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
