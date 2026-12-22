import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { gerarQr } from '../api/visitante';
import { fmtBRL } from '../lib/format';
import { Dados, Esqueleto, Falha } from '../ui/estado';
import { useCartao, useContagem, useEventId } from './consultas';
import { Qr } from './Qr';

export default function Pagar() {
  const id = useEventId();
  const cartao = useCartao(3000);
  const podeUsar = cartao.data?.status === 'ATIVO';
  const token = useQuery({
    queryKey: ['v', id, 'qr'],
    queryFn: async ({ signal }) => {
      // Conta desde o pedido: sobra de menos, nunca de mais.
      const inicio = performance.now();
      const t = await gerarQr(id, signal);
      return { ...t, fim: inicio + t.expiraEmSegundos * 1000 };
    },
    enabled: podeUsar,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const resta = useContagem(token.data?.fim ?? null);
  const vencido = !!token.data && resta <= 0;
  const { refetch, isFetching, isError } = token;
  useEffect(() => {
    if (vencido && !isFetching && !isError) void refetch();
  }, [vencido, isFetching, isError, refetch]);

  // Saldo caiu com a tela aberta: a barraca cobrou.
  const saldo = cartao.data?.saldo;
  const anterior = useRef<number | undefined>(undefined);
  const [debito, setDebito] = useState(0);
  useEffect(() => {
    if (saldo === undefined) return;
    if (anterior.current !== undefined && saldo < anterior.current) {
      setDebito(Math.round((anterior.current - saldo) * 100) / 100);
      navigator.vibrate?.(120);
      void refetch();
    }
    anterior.current = saldo;
  }, [saldo, refetch]);

  // Tela acesa enquanto o atendente lê. Sem suporte, segue normal.
  useEffect(() => {
    let trava: WakeLockSentinel | undefined;
    let saiu = false;
    navigator.wakeLock
      ?.request('screen')
      .then((t) => {
        if (saiu) void t.release();
        else trava = t;
      })
      .catch(() => {});
    return () => {
      saiu = true;
      void trava?.release();
    };
  }, []);

  return (
    <Dados q={cartao}>
      {(c) => (
        <div className="pagar">
          <h1>Mostre ao atendente</h1>
          <p className="pagar-saldo">
            Saldo <b>{fmtBRL(c.saldo)}</b>
          </p>
          {debito > 0 && (
            <p className="ok-caixa" role="status">
              Saíram {fmtBRL(debito)} do seu cartão.
            </p>
          )}
          {c.status === 'BLOQUEADO' ? (
            <p className="erro-caixa">Cartão bloqueado. Procure um caixa do evento com documento.</p>
          ) : token.isError && (vencido || !token.data) ? (
            <Falha erro={token.error} tentar={() => void refetch()} />
          ) : !token.data || vencido ? (
            <Esqueleto linhas={4} />
          ) : (
            <>
              <Qr texto={token.data.payload} nome="QR Code de pagamento" />
              <p className="pagar-codigo">{token.data.codigo}</p>
              <p className="nota">Muda em {resta} s. Print não funciona.</p>
            </>
          )}
          {c.saldo <= 0 && c.status === 'ATIVO' && (
            <p className="alerta">
              Sem saldo. <Link to={`/cartao/e/${encodeURIComponent(id)}/recarga`}>Recarregar agora</Link>
            </p>
          )}
        </div>
      )}
    </Dados>
  );
}
