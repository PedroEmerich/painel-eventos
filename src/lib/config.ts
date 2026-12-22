/** Dados fictícios e sem login. Ligado só pelo arquivo .env.demo. */
export const DEMO = import.meta.env.VITE_DEMO === '1';

/** Sem valor padrão de propósito: faltou configurar, a tela avisa. */
export const API_URL: string | null = DEMO
  ? '/demo'
  : import.meta.env.VITE_API_URL?.replace(/\/+$/, '') || null;

export const TIMEOUT_MS = 15_000;
export const POR_PAGINA = 50;
/** Telas "ao vivo" buscam de novo neste intervalo. */
export const INTERVALO_AO_VIVO_MS = 10_000;
export const INTERVALO_PIX_MS = 3_000;
