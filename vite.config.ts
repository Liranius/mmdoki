import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  build: { license: { fileName: 'licenses.md' } },
  // Discover the lazy runtime up front so the first file selection doesn't trigger a dev reload.
  optimizeDeps: { entries: ['index.html', 'src/scene/pmx.ts', 'src/scene/zip.ts'] },
  plugins: [
    vue(),
    VitePWA({
      manifest: {
        name: 'MMDoki',
        short_name: 'MMDoki',
        lang: 'zh-CN',
        display: 'standalone',
        background_color: '#f4f1ff',
        theme_color: '#527eff',
        icons: [192, 512].map((size) => ({
          src: `icon-${size}.png`,
          sizes: `${size}x${size}`,
          type: 'image/png',
        })),
      },
      workbox: {
        globPatterns: ['**/*.{html,css,js,svg,png,wasm}'],
      },
    }),
  ],
});
