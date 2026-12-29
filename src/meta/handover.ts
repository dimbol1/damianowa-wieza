/**
 * The game on the home screen of an iPhone has a storage of its own, so it would start with an empty save. The storage of
 * files for offline use is shared with Safari there, so the browser leaves a copy in it. If a phone does not share it,
 * nothing is lost: export and import still work.
 */
const BOX = 'wieza-zapis', NAME = './zapis-do-przeniesienia';

export async function leaveSave(text: string): Promise<void> {
  try {
    await (await caches.open(BOX)).put(NAME, new Response(text));
  } catch {
    // No such storage here.
  }
}
/** After starting over nobody may find the old one there. */
export async function dropSave(): Promise<void> {
  try {
    await caches.delete(BOX);
  } catch {
    // Nothing was left either.
  }
}
export async function findSave(): Promise<string | null> {
  try {
    return (await (await (await caches.open(BOX)).match(NAME))?.text()) ?? null;
  } catch {
    return null;
  }
}
