import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import * as api from '../api/gestao';
import { Forma, FORMAS, type Movimento } from '../api/schemas';
import { fmtBRL, fmtDiaMes, fmtHora, lerDinheiro } from '../lib/format';
import { Dinheiro, Escolha, Texto } from '../ui/campos';
import { CampoInvalido, Dialogo, useIdempotencia } from '../ui/form';
import type { Coluna } from '../ui/tabela';
import { avisar } from '../ui/toast';
import { useGestao, useRecarregar } from './contexto';

export const NOME_TIPO: Record<Movimento['type'], string> = {
  CARGA: 'Carga',
  VENDA: 'Venda',
  ZERAMENTO: 'Devolução',
  TRANSFERENCIA_ENTRADA: 'Transferência recebida',
  TRANSFERENCIA_SAIDA: 'Transferência enviada',
  BLOQUEIO: 'Bloqueio',
  DESBLOQUEIO: 'Desbloqueio',
};
const entra = (m: Movimento) => m.type === 'CARGA' || m.type === 'TRANSFERENCIA_ENTRADA';

export function detalhe(m: Movimento) {
  if (m.type === 'VENDA') return `${m.qty ?? 1}x ${m.produto || 'produto'}, ${m.barraca}`;
  if (m.type === 'CARGA') return [m.paymentMethod, m.codCaixa && `caixa ${m.codCaixa}`].filter(Boolean).join(', ');
  return m.codCaixa ? `Caixa ${m.codCaixa}` : '';
}

export const colunasMovimento: Coluna<Movimento>[] = [
  { titulo: 'Quando', celula: (m) => `${fmtDiaMes(m.date)} ${fmtHora(m.time)}` },
  { titulo: 'Tipo', chefe: true, celula: (m) => NOME_TIPO[m.type] },
  {
    titulo: 'Detalhe',
    celula: (m) => (
      <>
        {detalhe(m)}
        {m.note && <small className="bloco fraco">{m.note}</small>}
      </>
    ),
  },
  {
    titulo: 'Valor',
    num: true,
    celula: (m) => (m.amount ? <b className={entra(m) ? 'entra' : undefined}>{(entra(m) ? '+' : '−') + fmtBRL(m.amount)}</b> : ''),
  },
  {
    titulo: 'Situação',
    celula: (m) => <span className={m.status === 'CANCELADA' ? 'selo selo-erro' : 'selo'}>{m.status === 'CANCELADA' ? 'Cancelada' : 'Ativa'}</span>,
  },
];
export const classeMovimento = (m: Movimento) => (m.status === 'CANCELADA' ? 'cancelada' : undefined);

type Acao = 'cancelar' | 'forma' | 'valor';

/** Cancelar venda, cancelar carga, trocar forma ou valor. */
export function useAcoesMovimento() {
  const [aberta, setAberta] = useState<{ acao: Acao; m: Movimento } | null>(null);
  const coluna: Coluna<Movimento> = {
    titulo: 'Ações',
    celula: (m) =>
      m.status === 'CANCELADA' || (m.type !== 'CARGA' && m.type !== 'VENDA') ? null : (
        <span className="acoes">
          {m.type === 'CARGA' && (
            <>
              <button type="button" className="btn-texto" onClick={() => setAberta({ acao: 'forma', m })}>
                Trocar forma
              </button>
              <button type="button" className="btn-texto" onClick={() => setAberta({ acao: 'valor', m })}>
                Corrigir valor
              </button>
            </>
          )}
          <button type="button" className="btn-texto perigo" onClick={() => setAberta({ acao: 'cancelar', m })}>
            {m.type === 'CARGA' ? 'Cancelar carga' : 'Cancelar venda'}
          </button>
        </span>
      ),
  };
  return { coluna, dialogo: aberta && <AcaoMovimento {...aberta} fechar={() => setAberta(null)} /> };
}

function AcaoMovimento({ acao, m, fechar }: { acao: Acao; m: Movimento; fechar: () => void }) {
  const { evento } = useGestao();
  const recarregar = useRecarregar();
  const idem = useIdempotencia();
  const nome = m.type === 'CARGA' ? 'carga' : 'venda';
  const pronto = (t: string) => {
    recarregar();
    avisar(t);
  };

  if (acao === 'cancelar')
    return (
      <Dialogo
        titulo={`Cancelar ${nome}`}
        acao={`Cancelar ${nome}`}
        perigo
        fechar={fechar}
        enviar={async (v) => {
          const motivo = v.t('motivo');
          await api.cancelarMovimento(evento.id, m.id, motivo, idem.chave([m.id, motivo]));
          pronto(`${m.type === 'CARGA' ? 'Carga' : 'Venda'} de ${fmtBRL(m.amount)} cancelada.`);
        }}
      >
        {(erros) => (
          <>
            <p>
              <b>{fmtBRL(m.amount)}</b> no cartão <b>{m.cardUid}</b>. {detalhe(m)}.
            </p>
            <p>
              {m.type === 'CARGA'
                ? `O valor sai do cartão e do caixa. Prazo de estorno do evento: ${evento.tempoEstorno} minutos.`
                : 'O valor volta para o cartão e sai da barraca.'}
            </p>
            <Texto label="Motivo" name="motivo" required maxLength={200} erro={erros.motivo} />
          </>
        )}
      </Dialogo>
    );

  if (acao === 'forma')
    return (
      <Dialogo
        titulo="Trocar forma de pagamento"
        acao="Trocar forma"
        fechar={fechar}
        enviar={async (v) => {
          const paymentMethod = Forma.parse(v.t('paymentMethod'));
          if (paymentMethod === m.paymentMethod) throw new CampoInvalido({ paymentMethod: 'Essa já é a forma atual.' });
          await api.ajustarCarga(evento.id, m.id, { paymentMethod }, idem.chave([m.id, paymentMethod]));
          pronto(`Forma trocada para ${paymentMethod}.`);
        }}
      >
        {(erros) => (
          <>
            <p>
              Carga de <b>{fmtBRL(m.amount)}</b> no cartão <b>{m.cardUid}</b>.
            </p>
            <Escolha label="Forma correta" name="paymentMethod" defaultValue={m.paymentMethod ?? ''} erro={erros.paymentMethod}>
              {FORMAS.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </Escolha>
          </>
        )}
      </Dialogo>
    );

  return (
    <Dialogo
      titulo="Corrigir valor da carga"
      acao="Corrigir valor"
      fechar={fechar}
      enviar={async (v) => {
        const amount = lerDinheiro(v.t('amount'));
        if (amount <= 0) throw new CampoInvalido({ amount: 'Informe um valor maior que zero.' });
        if (amount > evento.maxCarga) throw new CampoInvalido({ amount: `O limite do evento é ${fmtBRL(evento.maxCarga)}.` });
        await api.ajustarCarga(evento.id, m.id, { amount }, idem.chave([m.id, amount]));
        pronto(`Carga corrigida para ${fmtBRL(amount)}.`);
      }}
    >
      {(erros) => (
        <>
          <p>
            Valor atual: <b>{fmtBRL(m.amount)}</b>, cartão <b>{m.cardUid}</b>.
          </p>
          <Dinheiro label="Valor correto (R$)" name="amount" required valor={m.amount} erro={erros.amount} />
        </>
      )}
    </Dialogo>
  );
}

export function EscolhaCaixa({ valor, erro }: { valor?: string | undefined; erro?: string | undefined }) {
  const q = useQuery({ queryKey: ['usuarios'], queryFn: ({ signal }) => api.getUsuarios(signal) });
  const lista = q.data?.filter((u) => u.codCaixa && (u.ativo || u.id === valor)) ?? [];
  return (
    <Escolha
      // Remonta quando a lista chega, senão o valor inicial se perde.
      key={q.data ? 'ok' : 'carregando'}
      label="Caixa"
      name="caixaUserId"
      required
      defaultValue={valor ?? ''}
      disabled={!q.data}
      erro={erro ?? (q.isError ? 'Lista de caixas não carregou. Feche e abra de novo.' : undefined)}
    >
      <option value="" disabled>
        {q.isPending ? 'Carregando…' : 'Escolha o caixa'}
      </option>
      {lista.map((u) => (
        <option key={u.id} value={u.id}>
          {u.codCaixa}, {u.nome}
        </option>
      ))}
    </Escolha>
  );
}
