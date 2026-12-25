import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Everything (code, fonts) is inlined, so dist/index.html is the whole game.
export default defineConfig({ base: './', plugins: [viteSingleFile()], build: { assetsInlineLimit: 1e8, chunkSizeWarningLimit: 5000 } });
