import { URL, fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import viteReact from '@vitejs/plugin-react';
import viteTsConfigPaths from 'vite-tsconfig-paths';

const subscriptionsApiMock = fileURLToPath(
  new URL('./src/test-utils/subscriptions-api.mock.ts', import.meta.url),
);

export default defineConfig({
  resolve: {
    alias: {
      '../-api/subscriptions': subscriptionsApiMock,
    },
  },
  plugins: [
    viteTsConfigPaths({
      projects: ['./tsconfig.json'],
    }),
    viteReact(),
  ],
  test: {
    globals: true,
    setupFiles: ['./vitest.browser.setup.ts'],
    include: ['src/**/*.browser.{test,spec}.{ts,tsx}'],
    deps: {
      optimizer: {
        web: {
          enabled: false,
        },
      },
    },
    browser: {
      enabled: true,
      provider: playwright(),
      instances: [
        {
          browser: 'chromium',
        },
      ],
      headless: true,
      viewport: {
        width: 1280,
        height: 720,
      },
      screenshotFailures: true,
    },
  },
});
