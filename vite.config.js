import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Two self-contained pages: index.html is the game, walk.html (WALK=1) is the first-person 3D store.
const walk = !!process.env.WALK;
export default defineConfig({ base: './', plugins: [viteSingleFile()], build: { assetsInlineLimit: 1e8, chunkSizeWarningLimit: 9000, emptyOutDir: !walk, rollupOptions: { input: walk ? 'walk.html' : 'index.html' } } });
