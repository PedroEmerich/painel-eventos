import { keepPreviousData, useQuery } from '@tanstack/react-query';
import * as api from '../api/gestao';
import { INTERVALO_AO_VIVO_MS } from '../lib/config';
import { useGestao } from './contexto';

export function useCaixas(data: string, aoVivo = false) {
  const { evento } = useGestao();
  return useQuery({
    queryKey: ['ev', evento.id, 'caixas', data],
    queryFn: ({ signal }) => api.getCaixas(evento.id, data, signal),
    refetchInterval: aoVivo && INTERVALO_AO_VIVO_MS,
    placeholderData: keepPreviousData,
  });
}
export function useVendas(data: string, aoVivo = false) {
  const { evento } = useGestao();
  return useQuery({
    queryKey: ['ev', evento.id, 'vendas', data],
    queryFn: ({ signal }) => api.getVendas(evento.id, data, signal),
    refetchInterval: aoVivo && INTERVALO_AO_VIVO_MS,
    placeholderData: keepPreviousData,
  });
}
export function useMovimentos(f: api.FiltroMovimentos) {
  const { evento } = useGestao();
  return useQuery({
    queryKey: ['ev', evento.id, 'movimentos', f],
    queryFn: ({ signal }) => api.getMovimentos(evento.id, f, signal),
    placeholderData: keepPreviousData,
  });
}
export function useBarracas() {
  const { evento } = useGestao();
  return useQuery({ queryKey: ['ev', evento.id, 'barracas'], queryFn: ({ signal }) => api.getBarracas(evento.id, signal) });
}
