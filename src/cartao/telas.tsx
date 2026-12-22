import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import * as api from '../api/visitante';
import type { ItemCardapio, Lancamento } from '../api/schemas';
import { fmtBRL, fmtDiaMes } from '../lib/format';
import { Escolha, Texto } from '../ui/campos';
import { Dados, Paginacao, Vazio } from '../ui/estado';
import { Rosca } from '../ui/graficos';
import { useCartao, useEventId } from './consultas';

function useExtrato(tipo: string, page: number, pageSize: number) {
  const id = useEventId();
  return useQuery({
    queryKey: ['v', id, 'extrato', tipo, page, pageSize],
    queryFn: ({ signal }) => api.getExtrato(id, { tipo, page, pageSize }, signal),
    placeholderData: keepPreviousData,
  });
}

function Lancamentos({ itens }: { itens: Lancamento[] }) {
  return (
    <ul className="lancamentos">
      {itens.map((l) => (
        <li key={l.id}>
          <span>
            <b>{l.titulo}</b>
            <small>{[l.local, `${fmtDiaMes(l.date)} às ${l.time}`].filter(Boolean).join(', ')}</small>
          </span>
          <b className={l.tipo === 'CREDITO' ? 'num entra' : 'num'}>{(l.tipo === 'CREDITO' ? '+' : '−') + fmtBRL(l.amount)}</b>
        </li>
      ))}
    </ul>
  );
}

const CHAVE_OCULTO = 'gatevendas.saldo-oculto';
const lerOculto = () => {
  try {
    return localStorage.getItem(CHAVE_OCULTO) === '1';
  } catch {
    return false;
  }
};

export function Inicio() {
  const q = useCartao();
  const ultimos = useExtrato('', 1, 4);
  const [oculto, setOculto] = useState(lerOculto);
  return (
    <>
      <Dados q={q} linhas={4}>
        {(c) => (
          <>
            <section className="barraca">
              <Link to="/cartao">{c.evento.nome ? `${c.evento.nome}. Trocar evento` : 'Escolher evento'}</Link>
              <div className="carteira">
              <small>Saldo</small>
              <h1>
                {oculto ? 'R$ ••••' : fmtBRL(c.saldo)}
              </h1>
              <button
                type="button"
                className="btn-texto"
                onClick={() => {
                  setOculto(!oculto);
                  try {
                    localStorage.setItem(CHAVE_OCULTO, oculto ? '0' : '1');
                  } catch {
                    /* só não lembra na próxima */
                  }
                }}
              >
                {oculto ? 'Mostrar saldo' : 'Ocultar saldo'}
              </button>
              <p>
                <span>{c.titular || 'Sem titular'}</span>
                <span className="num">{c.uid || 'Sem cartão'}</span>
              </p>
              </div>
            </section>
            {c.status === 'BLOQUEADO' ? (
              <p className="erro-caixa">Cartão bloqueado. Procure um caixa do evento com documento.</p>
            ) : (
              <div className="principais">
                <Link className="btn btn-forte btn-grande" to="pagar">
                  Pagar na barraca
                </Link>
                <Link className="btn btn-grande" to="recarga">
                  Recarregar
                </Link>
              </div>
            )}
          </>
        )}
      </Dados>
      <section>
        <div className="titulo">
          <h2>Últimos lançamentos</h2>
          <Link to="extrato">Ver extrato</Link>
        </div>
        <Dados q={ultimos} linhas={3}>
          {(d) => (d.items.length ? <Lancamentos itens={d.items} /> : <Vazio>Nada ainda. Faça a primeira recarga.</Vazio>)}
        </Dados>
      </section>
    </>
  );
}

export function Extrato() {
  const [tipo, setTipo] = useState('');
  const [page, setPage] = useState(1);
  const q = useExtrato(tipo, page, 30);
  return (
    <>
      <h1>Extrato</h1>
      <div className="abas" role="group" aria-label="Filtro">
        {[
          ['', 'Tudo'],
          ['CREDITO', 'Recargas'],
          ['DEBITO', 'Consumo'],
        ].map(([v = '', nome]) => (
          <button
            key={v}
            type="button"
            aria-pressed={tipo === v}
            onClick={() => {
              setTipo(v);
              setPage(1);
            }}
          >
            {nome}
          </button>
        ))}
      </div>
      <Dados q={q} linhas={8}>
        {(d) => (
          <>
            <section>
              <Rosca
                titulo="Recebido"
                fatias={[
                  { nome: 'Saiu', cor: 2, valor: d.totalDebitos },
                  { nome: 'Ainda no cartão', cor: 1, valor: Math.max(0, d.totalCreditos - d.totalDebitos) },
                ]}
              />
              <p className="nota">Entraram {fmtBRL(d.totalCreditos)} até agora.</p>
            </section>
            {d.items.length ? <Lancamentos itens={d.items} /> : <Vazio>Nenhum lançamento aqui.</Vazio>}
            <Paginacao {...d} ir={setPage} />
          </>
        )}
      </Dados>
    </>
  );
}

const semAcento = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function agrupar(itens: ItemCardapio[]) {
  const m = new Map<string, ItemCardapio[]>();
  for (const i of itens) {
    const g = m.get(i.barraca);
    if (g) g.push(i);
    else m.set(i.barraca, [i]);
  }
  return m;
}

export function Cardapio() {
  const id = useEventId();
  const [busca, setBusca] = useState('');
  const [cat, setCat] = useState('');
  const [barraca, setBarraca] = useState('');
  const q = useQuery({ queryKey: ['v', id, 'cardapio'], queryFn: ({ signal }) => api.getCardapio(id, signal), staleTime: 60_000 });
  return (
    <>
      <h1>Cardápio</h1>
      <Dados q={q} linhas={8}>
        {(itens) => {
          const t = semAcento(busca.trim());
          const vistos = itens.filter((i) => (!cat || i.categoria === cat) && (!barraca || i.barraca === barraca) && semAcento(`${i.nome} ${i.barraca}`).includes(t));
          const porBarraca = agrupar(vistos);
          return (
            <>
              <div className="filtros">
                <Texto label="O que você procura?" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
                <Escolha label="Barraca" value={barraca} onChange={(e) => setBarraca(e.target.value)}>
                  <option value="">Todas</option>
                  {[...new Set(itens.map((i) => i.barraca))].sort().map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </Escolha>
              </div>
              <div className="abas" role="group" aria-label="Categoria">
                {['', ...new Set(itens.map((i) => i.categoria))].map((c) => (
                  <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>
                    {c || 'Tudo'}
                  </button>
                ))}
              </div>
              {!vistos.length && <Vazio>{itens.length ? 'Nada com esse filtro.' : 'Cardápio ainda não publicado.'}</Vazio>}
              {[...porBarraca].map(([nome, lista]) => (
                <section key={nome} className="cardapio">
                  <h2>{nome}</h2>
                  <ul>
                    {lista.map((i) => (
                      <li key={i.id} className={i.disponivel ? undefined : 'inativa'}>
                        <span>{i.nome}</span>
                        <b className="num">{i.disponivel ? fmtBRL(i.preco) : 'Acabou'}</b>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </>
          );
        }}
      </Dados>
    </>
  );
}
