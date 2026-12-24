import './style.css';
import { App } from './view/app';

async function main(): Promise<void> {
  // Canvas text needs the fonts first. A slow or failed font must not block the game.
  const fonts = ['400 40px "Tilt Neon"', '600 20px "Barlow SC"'].map((f) => document.fonts.load(f, 'Wieża ąęłńóśźż'));
  await Promise.race([Promise.allSettled(fonts), new Promise((r) => setTimeout(r, 2500))]);
  new App().start();
}
void main();
