import { defineConfig } from 'vite';
import { offline } from './offline/plugin.mjs';

export default defineConfig({
  base: './', // relative paths: the build also works in a sub-directory
  build: { target: ['es2019', 'safari15', 'chrome80'], chunkSizeWarningLimit: 1900 },
  plugins: [offline()],
});
