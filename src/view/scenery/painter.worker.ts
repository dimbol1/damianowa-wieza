import tilt from '../../assets/fonts/tilt-neon-latin-400-normal.woff2?url';
import tiltExt from '../../assets/fonts/tilt-neon-latin-ext-400-normal.woff2?url';
import { dropBench } from '../art/glitchArt';
import { forCard, pictureOf, type Answer, type Ask } from './painting';

/** Paints the scenery beside the game. Only plain pixels go back: a canvas would have to be fetched from the graphics process by the game itself. */
interface Room { document?: unknown; fonts: { add(face: FontFace): void }; postMessage(answer: Answer, give?: Transferable[]): void; onmessage: ((e: MessageEvent<Ask>) => void) | null }
const room = self as unknown as Room;
// The drawings ask the page for small canvases of their own.
room.document = { createElement: () => new OffscreenCanvas(1, 1) };
const fail = (e: unknown): void => room.postMessage({ failed: String((e as Error | undefined)?.message ?? e) });

const fonts = (async () => {
  const wide = { unicodeRange: 'U+0100-02AF, U+1E00-1EFF' };
  for (const face of [new FontFace('Tilt Neon', `url(${new URL(tilt, self.location.href).href})`), new FontFace('Tilt Neon', `url(${new URL(tiltExt, self.location.href).href})`, wide)]) room.fonts.add(await face.load());
  if (!new OffscreenCanvas(1, 1).getContext('2d')) throw new Error('no canvas');
  room.postMessage({ ready: true });
})();
fonts.catch(fail);

room.onmessage = ({ data: { id, order } }) => void fonts.then(() => {
  const picture = pictureOf(order), width = Math.max(1, Math.round(picture.width)), height = Math.max(1, Math.round(picture.height));
  const canvas = new OffscreenCanvas(width, height), c = canvas.getContext('2d', { willReadFrequently: true }) as unknown as CanvasRenderingContext2D;
  picture.draw(c);
  c.setTransform(1, 0, 0, 1, 0, 0);
  picture.finish?.(c);
  const data = forCard(c.getImageData(0, 0, width, height).data, width);
  canvas.width = canvas.height = 1;
  dropBench();
  room.postMessage({ id, width, height, data }, [data.buffer]);
}).catch(fail);
