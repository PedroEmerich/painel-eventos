import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import * as api from '../api/visitante';
import { INTERVALO_AO_VIVO_MS } from '../lib/config';

export const useEventId = () => useParams().eventId ?? '';

export function useCartao(intervalo = INTERVALO_AO_VIVO_MS) {
  const id = useEventId();
  return useQuery({
    queryKey: ['v', id, 'cartao'],
    queryFn: ({ signal }) => api.getCartao(id, signal),
    refetchInterval: intervalo,
  });
}

/** Segundos até `fim` (ms de performance.now, imune a relógio errado). */
export function useContagem(fim: number | null) {
  const [, bater] = useState(0);
  useEffect(() => {
    if (fim === null) return;
    const t = setInterval(() => bater((n) => n + 1), 500);
    return () => clearInterval(t);
  }, [fim]);
  return fim === null ? 0 : Math.max(0, Math.ceil((fim - performance.now()) / 1000));
}
