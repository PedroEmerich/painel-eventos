import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext } from 'react';
import type { Dia, Evento } from '../api/schemas';

export interface Gestao {
  evento: Evento;
  dias: Dia[];
  /** Vazia = evento inteiro. */
  data: string;
}
export const GestaoContexto = createContext<Gestao | null>(null);
export function useGestao() {
  const g = useContext(GestaoContexto);
  if (!g) throw new Error('useGestao fora do painel');
  return g;
}

/** Depois de escrever, tudo do evento é buscado de novo. */
export function useRecarregar() {
  const { evento } = useGestao();
  const qc = useQueryClient();
  return useCallback(() => void qc.invalidateQueries({ queryKey: ['ev', evento.id] }), [qc, evento.id]);
}

/** Datas do calendário cobertas pelos dias do evento. */
export function datasDoEvento(dias: Dia[]) {
  const s = new Set<string>();
  for (const d of dias) {
    const t = new Date(`${d.diaInicial}T00:00:00Z`);
    for (let i = 0; i < 60; i++) {
      const iso = t.toISOString().slice(0, 10);
      if (iso > d.diaFinal) break;
      s.add(iso);
      t.setUTCDate(t.getUTCDate() + 1);
    }
  }
  return [...s].sort();
}

export const TELAS = [
  { grupo: 'Ao vivo', itens: [
    { rota: 'resumo', nome: 'Visão geral' },
    { rota: 'caixas', nome: 'Caixas' },
    { rota: 'vendas', nome: 'Vendas' },
    { rota: 'cartoes', nome: 'Cartões' },
  ] },
  { grupo: 'Fechamento', itens: [
    { rota: 'fechamento', nome: 'Fechar caixas' },
    { rota: 'auditoria', nome: 'Auditoria' },
    { rota: 'relatorios', nome: 'Relatórios' },
  ] },
  { grupo: 'Configuração', itens: [
    { rota: 'evento', nome: 'Evento e datas' },
    { rota: 'barracas', nome: 'Barracas' },
    { rota: 'conferencia', nome: 'Conferência' },
    { rota: 'organizador', nome: 'Organizador' },
  ] },
] as const;
