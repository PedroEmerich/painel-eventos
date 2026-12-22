/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  /** '1' liga a demonstração: sem login, dados fictícios. */
  readonly VITE_DEMO?: string;
}
