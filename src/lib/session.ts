import { useSyncExternalStore } from 'react';
import { API_URL } from './config';

export type Perfil = 'operador' | 'visitante';
export interface Sessao {
  token: string;
  nome: string;
}

/**
 * Operador usa máquina compartilhada: sessão morre com a aba.
 * Visitante usa o próprio celular: sessão fica.
 */
const guarda: Record<Perfil, () => Storage> = {
  operador: () => sessionStorage,
  visitante: () => localStorage,
};
const chave = (p: Perfil) => `gatevendas.sessao.${p}`;
const ouvintes = new Set<() => void>();
const cache: Partial<Record<Perfil, Sessao | null>> = {};

function ler(p: Perfil): Sessao | null {
  try {
    const bruto = guarda[p]().getItem(chave(p));
    if (!bruto) return null;
    const v: unknown = JSON.parse(bruto);
    if (v && typeof v === 'object' && 'token' in v && 'nome' in v) {
      return { token: String(v.token), nome: String(v.nome) };
    }
  } catch {
    /* armazenamento bloqueado ou corrompido: trata como deslogado */
  }
  return null;
}

/** Sem servidor não há login: as telas abrem direto. */
const SEM_LOGIN: Sessao = { token: '', nome: '' };

export function getSessao(p: Perfil): Sessao | null {
  if (!API_URL) return SEM_LOGIN;
  const atual = cache[p];
  if (atual !== undefined) return atual;
  return (cache[p] = ler(p));
}

export function setSessao(p: Perfil, s: Sessao | null) {
  cache[p] = s;
  try {
    if (s) guarda[p]().setItem(chave(p), JSON.stringify(s));
    else guarda[p]().removeItem(chave(p));
  } catch {
    /* segue só em memória */
  }
  ouvintes.forEach((f) => f());
}

export function useSessao(p: Perfil) {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => getSessao(p),
  );
}
