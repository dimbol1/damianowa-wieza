export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  parent.append(node);
  return node;
}
/** A number the way people write it in the language of the page. */
export const count = (v: number): string => v.toLocaleString(document.documentElement.lang);
/** A number of floors with the right word: Polish has three of them, English two. `words`: for 1, for 2 to 4, for more. */
export function floors(n: number, words: readonly string[]): string {
  const ten = n % 100 - (n % 10), one = n % 10;
  return words[n === 1 ? 0 : one >= 2 && one <= 4 && ten !== 10 ? 1 : 2]!.replace('$', count(n));
}
