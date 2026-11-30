import path from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  clearScreen: false,
  build: {
    outDir: path.resolve(__dirname, 'dist-plugins/feifei'),
    emptyOutDir: true,
    target: ['safari13', 'chrome90'],
    lib: {
      entry: path.resolve(__dirname, 'plugins/feifei/src/index.ts'),
      formats: ['es'],
      fileName: () => 'renderer.mjs',
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
