import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import * as api from '../api/gestao';
import type { Cartao } from '../api/schemas';
import { fmtBRL, fmtData } from '../lib/format';
import { useAtraso } from '../lib/useAtraso';
import { Texto } from '../ui/campos';
import { Dados, Paginacao, Vazio } from '../ui/estado';
import { CampoInvalido, Dialogo, useIdempotencia } from '../ui/form';
import { Tabela } from '../ui/tabela';
import { avisar } from '../ui/toast';
import { useMovimentos } from './consultas';
import { useGestao, useRecarregar } from './contexto';
import { classeMovimento, colunasMovimento, EscolhaCaixa, useAcoesMovimento } from './movimento';

export default function Cartoes() {
  const { evento, data } = useGestao();
  const { cardId } = useParams();
  const [params] = useSearchParams();
  const [busca, setBusca] = useState('');
  const [page, setPage] = useState(1);
  const termo = useAtraso(busca.trim());
  const q = useQuery({
    queryKey: ['ev', evento.id, 'cartoes', termo, page],
    queryFn: ({ signal }) => api.getCartoes(evento.id, { busca: termo, page }, signal),
    placeholderData: keepPreviousData,
  });
  const s = params.toString() ? `?${params}` : '';
  const base = `/gestao/${evento.id}/cartoes`;

  return (
    <>
    <h1>Cartões</h1>
    <div className={cardId ? 'mestre com-detalhe' : 'mestre'}>
      <section className="mestre-lista">
        <Texto
          label="Buscar por número ou titular"
          type="search"
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value);
            setPage(1);
          }}
        />
        <Dados q={q}>
          {(d) => (
            <>
              {d.items.length ? (
                <ul className="lista">
                  {d.items.map((c) => (
                    <li key={c.id}>
                      <Link to={`${base}/${encodeURIComponent(c.id)}${s}`} aria-current={c.id === cardId ? 'true' : undefined}>
                        <span>
                          <b>{c.uid}</b>
                          <small>{c.holder || 'Sem titular'}</small>
                        </span>
                        <span className="num">
                          <b>{fmtBRL(c.saldo)}</b>
                          {c.status === 'BLOQUEADO' && <small className="perigo">Bloqueado</small>}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Vazio>{termo ? `Nenhum cartão com "${termo}".` : 'Nenhum cartão emitido neste evento.'}</Vazio>
              )}
              <Paginacao {...d} ir={setPage} />
            </>
          )}
        </Dados>
      </section>
      <section className="mestre-detalhe" aria-label="Cartão escolhido">
        {cardId ? (
          <>
            <Link className="voltar" to={base + s}>
              Voltar para a lista
            </Link>
            <Detalhe key={cardId + data} id={cardId} />
          </>
        ) : (
          <Vazio>Escolha um cartão para ver saldo, extrato e ações.</Vazio>
        )}
      </section>
    </div>
    </>
  );
}

function Detalhe({ id }: { id: string }) {
  const { evento, data } = useGestao();
  const [page, setPage] = useState(1);
  const [acao, setAcao] = useState<'bloqueio' | 'transferencia' | 'zeramento' | null>(null);
  const cartao = useQuery({
    queryKey: ['ev', evento.id, 'cartao', id],
    queryFn: ({ signal }) => api.getCartao(evento.id, id, signal),
  });
  const movs = useMovimentos({ data, cardId: id, page });
  const { coluna, dialogo } = useAcoesMovimento();
  // Com chaves: no Chrome novo scrollTo devolve uma promessa, e o React a chamaria como limpeza.
  useEffect(() => {
    document.getElementById('conteudo')?.scrollTo(0, 0);
  }, []);

  return (
    <Dados q={cartao} linhas={3}>
      {(c) => {
        const bloqueado = c.status === 'BLOQUEADO';
        return (
          <>
            <div className="cartao-topo">
              <div>
                <h2>
                  {c.uid} <span className={bloqueado ? 'selo selo-erro' : 'selo'}>{bloqueado ? 'Bloqueado' : 'Ativo'}</span>
                </h2>
                <p>{[c.holder || 'Sem titular', c.phone].filter(Boolean).join(', ')}</p>
              </div>
              <p className="cartao-saldo">
                <small>Saldo</small>
                {fmtBRL(c.saldo)}
              </p>
            </div>
            <div className="botoes">
              <button type="button" className="btn" onClick={() => setAcao('bloqueio')}>
                {bloqueado ? 'Desbloquear' : 'Bloquear'}
              </button>
              <button type="button" className="btn" disabled={bloqueado || c.saldo <= 0} onClick={() => setAcao('transferencia')}>
                Transferir saldo
              </button>
              <button type="button" className="btn" disabled={c.saldo <= 0} onClick={() => setAcao('zeramento')}>
                Devolver saldo
              </button>
            </div>
            <h3>{data ? `Extrato de ${fmtData(data)}` : 'Extrato'}</h3>
            <Dados q={movs}>
              {(d) => (
                <>
                  <Tabela
                    nome="Extrato do cartão"
                    linhas={d.items}
                    chave={(m) => m.id}
                    classe={classeMovimento}
                    vazio="Sem movimento nesta data."
                    colunas={[...colunasMovimento, coluna]}
                  />
                  <Paginacao {...d} ir={setPage} />
                </>
              )}
            </Dados>
            {dialogo}
            {acao && <AcaoCartao acao={acao} c={c} fechar={() => setAcao(null)} />}
          </>
        );
      }}
    </Dados>
  );
}

function AcaoCartao({ acao, c, fechar }: { acao: 'bloqueio' | 'transferencia' | 'zeramento'; c: Cartao; fechar: () => void }) {
  const { evento } = useGestao();
  const recarregar = useRecarregar();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const idem = useIdempotencia();

  if (acao === 'bloqueio') {
    const bloquear = c.status !== 'BLOQUEADO';
    return (
      <Dialogo
        titulo={bloquear ? 'Bloquear cartão' : 'Desbloquear cartão'}
        acao={bloquear ? 'Bloquear' : 'Desbloquear'}
        perigo={bloquear}
        fechar={fechar}
        enviar={async (v) => {
          const motivo = v.t('motivo');
          await api.bloquearCartao(evento.id, c.id, bloquear, motivo, idem.chave([c.id, bloquear, motivo]));
          recarregar();
          avisar(`Cartão ${c.uid} ${bloquear ? 'bloqueado' : 'desbloqueado'}.`);
        }}
      >
        {(erros) => (
          <>
            <p>
              Cartão <b>{c.uid}</b>, saldo de <b>{fmtBRL(c.saldo)}</b>. {bloquear ? 'Ele para de comprar na hora.' : 'Ele volta a comprar na hora.'}
            </p>
            <Texto label="Motivo" name="motivo" required maxLength={200} erro={erros.motivo} />
          </>
        )}
      </Dialogo>
    );
  }

  if (acao === 'transferencia')
    return (
      <Dialogo
        titulo="Transferir saldo"
        acao={`Transferir ${fmtBRL(c.saldo)}`}
        fechar={fechar}
        enviar={async (v) => {
          const body = { uidDestino: v.t('uidDestino').toUpperCase(), motivo: v.t('motivo') };
          if (body.uidDestino === c.uid.toUpperCase()) throw new CampoInvalido({ uidDestino: 'O destino precisa ser outro cartão.' });
          const novo = await api.transferirSaldo(evento.id, c.id, body, idem.chave([c.id, body]));
          recarregar();
          avisar(`${fmtBRL(c.saldo)} transferidos para ${novo.uid}.`);
          void nav(`/gestao/${evento.id}/cartoes/${encodeURIComponent(novo.id)}${params.toString() ? `?${params}` : ''}`);
        }}
      >
        {(erros) => (
          <>
            <p>
              Todo o saldo sai de <b>{c.uid}</b>, que fica bloqueado.
            </p>
            <Texto label="Número do novo cartão" name="uidDestino" required maxLength={32} className="maiuscula" dica="Aproxime no leitor ou digite." erro={erros.uidDestino} />
            <Texto label="Motivo" name="motivo" required maxLength={200} erro={erros.motivo} />
          </>
        )}
      </Dialogo>
    );

  return (
    <Dialogo
      titulo="Devolver saldo"
      acao={`Devolver ${fmtBRL(c.saldo)}`}
      perigo
      fechar={fechar}
      enviar={async (v) => {
        const body = { caixaUserId: v.t('caixaUserId'), saldoEsperado: c.saldo };
        await api.zerarCartao(evento.id, c.id, body, idem.chave([c.id, body]));
        recarregar();
        avisar(`${fmtBRL(c.saldo)} devolvidos. Cartão ${c.uid} zerado.`);
      }}
    >
      {(erros) => (
        <>
          <p>
            O cartão <b>{c.uid}</b> fica zerado e o valor sai do caixa escolhido.
          </p>
          {c.saldo > evento.maxDevolucao && (
            <p className="alerta">Acima do limite de devolução do evento, {fmtBRL(evento.maxDevolucao)}. O servidor pode recusar.</p>
          )}
          <EscolhaCaixa erro={erros.caixaUserId} />
        </>
      )}
    </Dialogo>
  );
}
