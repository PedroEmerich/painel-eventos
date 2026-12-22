import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const alvo = env.API_PROXY;
  return {
    // Relativo: funciona na raiz do domínio ou em subpasta (GitHub Pages).
    base: './',
    plugins: [react()],
    server: alvo
      ? { proxy: { '/api': { target: alvo, changeOrigin: true, rewrite: (p) => p.replace(/^\/api/, '') } } }
      : {},
    test: { include: ['src/**/*.test.ts'] },
  };
});
