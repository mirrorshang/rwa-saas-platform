import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import UnoCSS from 'unocss/vite';

export default defineConfig(({ mode }) => ({
  plugins: [tailwindcss(), UnoCSS(fileURLToPath(new URL('./uno.config.ts', import.meta.url)))],
  define: { __WDEX_DEMO_BUILD__: JSON.stringify(mode === 'demo') },
}));
