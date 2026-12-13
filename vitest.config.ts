import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';
export default defineConfig({
  plugins: [vue()],
  test: {
    include: ['tests/**/*.test.ts', '**/src/**/__tests__/**/*.test.ts'],
    testTimeout: 30000,
    // Let Vite resolve the extensionless ESM imports in the official PMX loader.
    server: { deps: { inline: ['babylon-mmd'] } },
  },
});
