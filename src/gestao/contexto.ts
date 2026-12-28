import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext } from 'react';
import type { Dia, Evento } from '../api/schemas';
import { agora, fmtDiaMes } from '../lib/format';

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
  return useCallback(() => qc.invalidateQueries({ queryKey: ['ev', evento.id] }), [qc, evento.id]);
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

/** "20/12 a 22/12", ou um dia só. */
export function periodo(dias: Dia[]) {
  const d = datasDoEvento(dias);
  const [de, ate] = [d[0], d.at(-1)];
  return !de || !ate ? '' : de === ate ? fmtDiaMes(de) : `${fmtDiaMes(de)} a ${fmtDiaMes(ate)}`;
}

/** Sai dos dias programados: o servidor não precisa mandar situação. */
export function situacaoDoEvento(dias: Dia[], quando = agora()): { texto: string; agora: boolean } {
  const ja = `${quando.data} ${quando.hora}`;
  if (!dias.length) return { texto: 'Sem dias programados', agora: false };
  if (dias.some((d) => `${d.diaInicial} ${d.horaInicial}` <= ja && ja < `${d.diaFinal} ${d.horaFinal}`)) return { texto: 'Acontecendo agora', agora: true };
  const proximo = dias.filter((d) => `${d.diaInicial} ${d.horaInicial}` > ja).sort((a, b) => (a.diaInicial + a.horaInicial).localeCompare(b.diaInicial + b.horaInicial))[0];
  if (!proximo) return { texto: 'Encerrado', agora: false };
  const n = Math.round((Date.parse(proximo.diaInicial) - Date.parse(quando.data)) / 86_400_000);
  return { texto: n === 0 ? `Abre hoje às ${proximo.horaInicial}` : n === 1 ? 'Abre amanhã' : `Abre em ${n} dias`, agora: false };
}

export const TELAS = [
  { grupo: 'Ao vivo', itens: [
    { rota: 'resumo', nome: 'Visão geral' },
    { rota: 'caixas', nome: 'Caixas' },
    { rota: 'vendas', nome: 'Vendas' },
    { rota: 'cartoes', nome: 'Cartões' },
  ] },
  { grupo: 'Configuração', itens: [
    { rota: 'eventos', nome: 'Eventos' },
    { rota: 'conferencia', nome: 'Conferência' },
    { rota: 'organizador', nome: 'Organizador' },
  ] },
  { grupo: 'Fechamento', itens: [
    { rota: 'fechamento', nome: 'Fechar caixas' },
    { rota: 'auditoria', nome: 'Auditoria' },
    { rota: 'relatorios', nome: 'Relatórios' },
  ] },
] as const;
