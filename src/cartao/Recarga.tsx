import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import * as api from '../api/visitante';
import type { CartaoVisitante } from '../api/schemas';
import { INTERVALO_PIX_MS } from '../lib/config';
import { fmtBRL, fmtDecimal, lerDinheiro } from '../lib/format';
import { Dinheiro } from '../ui/campos';
import { Dados } from '../ui/estado';
import { CampoInvalido, useEnvio, useIdempotencia } from '../ui/form';
import { avisar } from '../ui/toast';
import { Cedula } from './Cedula';
import { useCartao, useContagem, useEventId } from './consultas';
import { Qr } from './Qr';

/** A cobrança fica na URL: abrir o app do banco e voltar não perde nada. */
export default function Recarga() {
  const [params, setParams] = useSearchParams();
  const cobranca = params.get('cobranca');
  const q = useCartao();
  return (
    <Dados q={q}>
      {(c) =>
        cobranca ? (
          <Cobranca key={cobranca} id={cobranca} c={c} nova={() => setParams({}, { replace: true })} />
        ) : (
          <Valor c={c} criada={(id) => setParams({ cobranca: id }, { replace: true })} />
        )
      }
    </Dados>
  );
}

const NOTAS = [20, 50, 100, 200];

function Valor({ c, criada }: { c: CartaoVisitante; criada: (id: string) => void }) {
  const eventId = useEventId();
  const qc = useQueryClient();
  const idem = useIdempotencia();
  const [valor, setValor] = useState(0);
  const { onSubmit, enviando, erro, campos } = useEnvio(async (v) => {
    const amount = lerDinheiro(v.t('amount'));
    if (amount < c.recargaMin) throw new CampoInvalido({ amount: `O mínimo é ${fmtBRL(c.recargaMin)}.` });
    if (amount > c.recargaMax) throw new CampoInvalido({ amount: `O máximo é ${fmtBRL(c.recargaMax)}.` });
    const inicio = performance.now();
    const r = await api.criarRecarga(eventId, amount, idem.chave([eventId, amount]));
    idem.concluir();
    qc.setQueryData(['v', eventId, 'recarga', r.id], { ...r, fim: inicio + r.expiraEmSegundos * 1000 });
    criada(r.id);
  });
  if (c.evento.situacao === 'ENCERRADO') return <p className="alerta">Evento encerrado. Não dá mais para recarregar.</p>;
  if (c.status === 'BLOQUEADO') return <p className="erro-caixa">Cartão bloqueado. Procure um caixa do evento.</p>;
  return (
    <form className="recarga" onSubmit={onSubmit}>
      <h1>Quanto quer colocar?</h1>
      <p className="nota">Saldo de agora: {fmtBRL(c.saldo)}</p>
      <div className="notas" role="group" aria-label="Valores prontos">
        {NOTAS.filter((n) => n >= c.recargaMin && n <= c.recargaMax).map((n) => (
          <button
            key={n}
            type="button"
            className={`cedula cedula-${n}`}
            aria-pressed={valor === n}
            aria-label={`${n} reais`}
            onClick={(e) => {
              const campo = e.currentTarget.form?.elements.namedItem('amount');
              if (campo instanceof HTMLInputElement) campo.value = fmtDecimal(n);
              setValor(n);
            }}
          >
            <Cedula valor={n} />
          </button>
        ))}
      </div>
      <Dinheiro
        label="Ou digite o valor (R$)"
        name="amount"
        required
        className="campo-grande"
        onChange={(e) => setValor(lerDinheiro(e.target.value))}
        dica={`De ${fmtBRL(c.recargaMin)} a ${fmtBRL(c.recargaMax)}.`}
        erro={campos.amount}
      />
      {erro && !campos.amount && (
        <p className="erro-caixa" role="alert">
          {erro}
        </p>
      )}
      <button className="btn btn-forte btn-grande" disabled={enviando}>
        {enviando ? 'Gerando PIX…' : valor > 0 ? `Gerar PIX de ${fmtBRL(valor)}` : 'Gerar PIX'}
      </button>
    </form>
  );
}

function Cobranca({ id, c, nova }: { id: string; c: CartaoVisitante; nova: () => void }) {
  const eventId = useEventId();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['v', eventId, 'recarga', id],
    queryFn: async ({ signal }) => {
      const inicio = performance.now();
      const r = await api.getRecarga(eventId, id, signal);
      return { ...r, fim: inicio + r.expiraEmSegundos * 1000 };
    },
    // Quem decide se pagou ou venceu é o servidor, nunca o relógio daqui.
    refetchInterval: ({ state }) => (!state.data || state.data.status === 'PENDENTE' ? INTERVALO_PIX_MS : false),
  });
  const status = q.data?.status;
  const resta = useContagem(status === 'PENDENTE' ? (q.data?.fim ?? null) : null);
  useEffect(() => {
    if (status === 'PAGA') {
      void qc.invalidateQueries({ queryKey: ['v', eventId, 'cartao'] });
      void qc.invalidateQueries({ queryKey: ['v', eventId, 'extrato'] });
    }
  }, [status, qc, eventId]);
  const base = `/cartao/e/${encodeURIComponent(eventId)}`;

  return (
    <>
      <Dados q={q}>
        {(r) => {
          if (r.status === 'PAGA')
            return (
              <div className="recarga" role="status">
                <h1>{fmtBRL(r.amount)} no cartão</h1>
                <p>
                  Saldo agora: <b>{fmtBRL(c.saldo)}</b>
                </p>
                <Link className="btn btn-forte btn-grande" to={`${base}/pagar`}>
                  Pagar na barraca
                </Link>
                <Link className="btn btn-grande" to={base}>
                  Ver cartão
                </Link>
              </div>
            );
          if (r.status !== 'PENDENTE')
            return (
              <div className="recarga">
                <h1>{r.status === 'EXPIRADA' ? 'Este PIX venceu' : 'PIX cancelado'}</h1>
                <p>Nada foi cobrado por este código. Se você já pagou, procure um caixa com o comprovante.</p>
                <button type="button" className="btn btn-forte btn-grande" onClick={nova}>
                  Gerar outro PIX
                </button>
              </div>
            );
          return (
            <div className="recarga">
              <h1>Pague {fmtBRL(r.amount)}</h1>
              <p>Copie o código e cole no app do seu banco. O saldo entra sozinho.</p>
              <button
                type="button"
                className="btn btn-forte btn-grande"
                onClick={() => {
                  const falhou = () => avisar('Não deu para copiar. Segure o código abaixo e copie.', true);
                  // clipboard não existe fora de HTTPS.
                  if (!navigator.clipboard) falhou();
                  else navigator.clipboard.writeText(r.copiaECola).then(() => avisar('Código PIX copiado.'), falhou);
                }}
              >
                Copiar código PIX
              </button>
              <p className="pix-codigo">{r.copiaECola}</p>
              <p className="aguardo" role="status">
                <i className="ponto" /> Esperando o pagamento
              </p>
              <p className="nota">
                {resta > 0 ? `Vence em ${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}` : 'Prazo acabou. Confirmando com o banco.'}
              </p>
              <details>
                <summary>Pagar com outro celular</summary>
                <Qr texto={r.copiaECola} nome="QR Code do PIX" />
              </details>
            </div>
          );
        }}
      </Dados>
      {status !== 'PAGA' && (
        <button type="button" className="btn-texto trocar-valor" onClick={nova}>
          Trocar valor
        </button>
      )}
    </>
  );
}
