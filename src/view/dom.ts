export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  parent.append(node);
  return node;
}
/** A number the way people write it in the language of the page. */
export const count = (v: number): string => v.toLocaleString(document.documentElement.lang);
