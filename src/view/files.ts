/** Hands a text file to the player: the share sheet on phones, a normal download elsewhere. */
export async function giveFile(name: string, text: string, preferShare: boolean): Promise<boolean> {
  const file = new File([text], name, { type: 'text/plain' });
  try {
    if (preferShare && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return true;
    }
  } catch (e) {
    // The player closed the share sheet: that is not an error.
    if ((e as Error).name === 'AbortError') return true;
  }
  try {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    return true;
  } catch {
    return false;
  }
}

/** Sends a link: the share sheet where there is one, otherwise it is copied. */
export async function shareLink(url: string, text: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share) { await navigator.share({ text, url }); return 'shared'; }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'shared';
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}
