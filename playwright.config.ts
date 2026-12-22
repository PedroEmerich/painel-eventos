import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const local = '/opt/pw-browsers/chromium';
export default defineConfig({
  testDir: 'e2e',
  timeout: 20_000,
  workers: 1,
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'pt-BR',
    ...(existsSync(local) && { launchOptions: { executablePath: local } }),
  },
  // API falsa existe só aqui, fora de src. O pacote publicado não a contém.
  webServer: [
    { command: 'node e2e/api-falsa.mjs', url: 'http://localhost:4174/saude', reuseExistingServer: !process.env.CI },
    {
      command: 'npx vite build --outDir node_modules/.e2e --emptyOutDir && npx vite preview --outDir node_modules/.e2e --port 4173',
      url: 'http://localhost:4173',
      env: { VITE_API_URL: 'http://localhost:4174' },
      reuseExistingServer: !process.env.CI,
    },
  ],
});
