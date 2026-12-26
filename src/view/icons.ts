/** Pictures on the buttons of the start screen, drawn as shapes: sharp on every screen and without a file to load. */
const PATHS = {
  missions: '<path fill="currentColor" fill-rule="evenodd" d="M14 4a12 12 0 1 0 12 12h-4a8 8 0 1 1-8-8zM14 11a5 5 0 1 0 5 5h-5z"/><path fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="m14 16 12-12M22 3v5h5"/>',
  shop: '<path fill="none" stroke="currentColor" stroke-width="3" d="M10 12V9a5 5 0 0 1 10 0v3"/><path fill="currentColor" fill-rule="evenodd" d="M4 11h22l2 15q0 3-3 3H5q-3 0-3-3zm11 3-1.7 4.3L9 20l4.300 1.700L15 26l1.700-4.300L21 20l-4.300-1.700z"/>',
  records: '<path fill="none" stroke="currentColor" stroke-width="2.600" d="M8 6H3q-.5 9 7 9M22 6h5q.5 9-7 9"/><path fill="currentColor" d="M7 3h16q0 15-6 17v4h5v4H8v-4h5v-4Q7 18 7 3z"/>',
  settings: '<path fill="currentColor" fill-rule="evenodd" d="m12.800 1h4.400l.8 4 2.500 1 3.400-2.300 3.100 3.100L24.800 10l1 2.500 4 .8v4.400l-4 .8-1 2.500 2.200 3.400-3.100 3.100-3.400-2.300-2.500 1-.8 4h-4.400l-.8-4-2.500-1-3.400 2.300L3 24.400 5.200 21l-1-2.500-4-.8v-4.400l4-.8 1-2.500L3 6.800l3.100-3.100L9.500 6l2.500-1zM15 10.500a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/>',
  daily: '<path fill="#ff00a8" d="M3 7q0-3 3-3h18q3 0 3 3v19q0 3-3 3H6q-3 0-3-3z"/><path fill="#fff" d="M6 12h18v12q0 2-2 2H8q-2 0-2-2zM8 1h3v6H8zM19 1h3v6h-3z"/><path fill="#7fc400" d="M14.500 13h4l-2.300 4.500h2.300L13 25l1.300-5.500H12z"/>',
  next: '<path fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="m11 7 8 8-8 8"/>',
} as const;
export type Icon = keyof typeof PATHS;
export function icon(name: Icon): Element {
  const box = document.createElement('template');
  box.innerHTML = `<svg viewBox="0 0 30 31" aria-hidden="true">${PATHS[name]}</svg>`;
  return box.content.firstElementChild!;
}
