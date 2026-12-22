import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import * as api from '../api/gestao';
import type { Movimento, Sangria } from '../api/schemas';
import { fmtBRL, fmtData, fmtHora } from '../lib/format';
import { Dados } from '../ui/estado';
import { Tabela } from '../ui/tabela';
import { useCaixas, useVendas } from './consultas';
import { useGestao } from './contexto';
import { diferenca } from './Fechamento';
import { detalhe, NOME_TIPO } from './movimento';

const TIPOS = [
  { id: 'vendas', nome: 'Vendas por produto' },
  { id: 'vendas-detalhe', nome: 'Vendas, uma a uma' },
  { id: 'caixas', nome: 'Caixas' },
  { id: 'caixas-detalhe', nome: 'Caixas, lançamento a lançamento' },
] as const;

export function Papel({ titulo, periodo, children }: { titulo: string; periodo: string; children: ReactNode }) {
  const { evento } = useGestao();
  const org = useQuery({ queryKey: ['organizador'], queryFn: ({ signal }) => api.getOrganizador(signal) });
  const [emissao] = useState(() => new Date().toLocaleString('pt-BR'));
  return (
    <article className="papel">
      <header>
        {evento.logo && <img src={evento.logo} alt="" />}
        <div>
          <h2>{titulo}</h2>
          <p>
            {evento.codigo}, {evento.nome}
          </p>
          <p>{periodo}</p>
        </div>
        <p className="papel-org">
          {org.data?.nome}
          <br />
          {org.data?.cnpj && `CNPJ ${org.data.cnpj}`}
          <br />
          Emitido em {emissao}
        </p>
      </header>
      {children}
    </article>
  );
}

export default function Relatorios() {
  const { data } = useGestao();
  const [params, setParams] = useSearchParams();
  const tipo = TIPOS.find((t) => t.id === params.get('modelo')) ?? TIPOS[0];
  return (
    <>
      <div className="titulo nao-imprime">
        <h1>Relatórios</h1>
        <button type="button" className="btn btn-forte" onClick={() => print()}>
          Imprimir ou salvar PDF
        </button>
      </div>
      <div className="abas nao-imprime" role="group" aria-label="Modelo">
        {TIPOS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={t === tipo}
            onClick={() =>
              setParams(
                (p) => {
                  p.set('modelo', t.id);
                  return p;
                },
                { replace: true },
              )
            }
          >
            {t.nome}
          </button>
        ))}
      </div>
      <Papel titulo={tipo.nome} periodo={data ? fmtData(data) : 'Evento inteiro'}>
        {tipo.id === 'vendas' && <VendasProduto />}
        {tipo.id === 'vendas-detalhe' && <VendasDetalhe />}
        {tipo.id === 'caixas' && <CaixasTotais />}
        {tipo.id === 'caixas-detalhe' && <CaixasDetalhe />}
      </Papel>
    </>
  );
}

function VendasProduto() {
  const { data } = useGestao();
  return (
    <Dados q={useVendas(data)}>
      {(d) => (
        <>
          {d.barracas.map((b) => (
            <section key={b.boothId}>
              <h3>{b.nome}</h3>
              <Tabela
                nome={b.nome}
                linhas={d.produtos.filter((p) => p.boothId === b.boothId)}
                chave={(p) => p.productId}
                vazio="Sem vendas."
                colunas={[
                  { titulo: 'Código', total: '', celula: (p) => p.cod },
                  { titulo: 'Produto', chefe: true, total: 'Total', celula: (p) => p.descr },
                  { titulo: 'Qtd', num: true, total: '', celula: (p) => p.qty },
                  { titulo: 'Vendido', num: true, total: fmtBRL(b.bruto), celula: (p) => fmtBRL(p.bruto) },
                  { titulo: 'Repasse', num: true, total: fmtBRL(b.repasse), celula: (p) => fmtBRL(p.repasse) },
                  { titulo: 'Evento', num: true, total: <b>{fmtBRL(b.liquido)}</b>, celula: (p) => fmtBRL(p.liquido) },
                ]}
              />
            </section>
          ))}
          <p className="papel-total">
            Vendido {fmtBRL(d.totais.bruto)}. Repasse {fmtBRL(d.totais.repasse)}. <b>Fica no evento {fmtBRL(d.totais.liquido)}.</b>
          </p>
        </>
      )}
    </Dados>
  );
}

const LOTE = 200;
/** Relatório precisa de tudo: busca página por página e mostra o andamento. */
function useTodos(type: string) {
  const { evento, data } = useGestao();
  const [lidos, setLidos] = useState(0);
  const q = useQuery({
    queryKey: ['ev', evento.id, 'todos', type, data],
    queryFn: async ({ signal }) => {
      const tudo = new Map<string, Movimento>();
      setLidos(0);
      for (let page = 1; ; page++) {
        const r = await api.getMovimentos(evento.id, { data, type, page, pageSize: LOTE }, signal);
        // Map: lançamento novo empurra as páginas e repetiria a linha.
        for (const m of r.items) tudo.set(m.id, m);
        setLidos(tudo.size);
        // Usa o pageSize da resposta: o servidor pode limitar o lote.
        if (!r.items.length || page * r.pageSize >= r.total) break;
      }
      return [...tudo.values()].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    },
    staleTime: 60_000,
  });
  return { q, lidos };
}

function VendasDetalhe() {
  const { q, lidos } = useTodos('VENDA');
  return (
    <>
      {q.isFetching && <p className="nota nao-imprime">{lidos} vendas lidas. Espere terminar para imprimir.</p>}
      <Dados q={q}>
        {(ms) => {
          const total = ms.reduce((s, m) => s + (m.status === 'ATIVA' ? Math.round(m.amount * 100) : 0), 0) / 100;
          return (
            <Tabela
              nome="Vendas"
              linhas={ms}
              chave={(m) => m.id}
              classe={(m) => (m.status === 'CANCELADA' ? 'cancelada' : undefined)}
              vazio="Sem vendas."
              colunas={[
                { titulo: 'Quando', total: '', celula: (m) => `${fmtData(m.date)} ${fmtHora(m.time)}` },
                { titulo: 'Cartão', total: '', celula: (m) => m.cardUid },
                { titulo: 'Barraca', total: '', celula: (m) => m.barraca },
                { titulo: 'Produto', chefe: true, total: 'Total ativo', celula: (m) => m.produto },
                { titulo: 'Qtd', num: true, total: '', celula: (m) => m.qty },
                { titulo: 'Situação', total: '', celula: (m) => (m.status === 'CANCELADA' ? 'Cancelada' : 'Ativa') },
                { titulo: 'Valor', num: true, total: <b>{fmtBRL(total)}</b>, celula: (m) => fmtBRL(m.amount) },
              ]}
            />
          );
        }}
      </Dados>
    </>
  );
}

function CaixasTotais() {
  const { data } = useGestao();
  return (
    <Dados q={useCaixas(data)}>
      {({ totais: t, caixas }) => (
        <Tabela
          nome="Caixas"
          linhas={caixas}
          chave={(c) => c.userId}
          vazio="Sem movimento."
          colunas={[
            { titulo: 'Caixa', chefe: true, total: 'Total', celula: (c) => <><b>{c.codCaixa}</b> {c.nome}</> },
            { titulo: 'PIX', num: true, total: fmtBRL(t.pix), celula: (c) => fmtBRL(c.pix) },
            { titulo: 'Débito', num: true, total: fmtBRL(t.debito), celula: (c) => fmtBRL(c.debito) },
            { titulo: 'Crédito', num: true, total: fmtBRL(t.credito), celula: (c) => fmtBRL(c.credito) },
            { titulo: 'Dinheiro', num: true, total: fmtBRL(t.dinheiro), celula: (c) => fmtBRL(c.dinheiro) },
            { titulo: 'Devoluções', num: true, total: fmtBRL(t.devolucoes), celula: (c) => fmtBRL(c.devolucoes) },
            { titulo: 'Sangrias', num: true, total: fmtBRL(t.sangrias), celula: (c) => fmtBRL(c.sangrias) },
            { titulo: 'Saldo', num: true, total: <b>{fmtBRL(t.saldo)}</b>, celula: (c) => <b>{fmtBRL(c.saldo)}</b> },
            // Contagem é do evento inteiro. Comparar com um dia só daria diferença falsa.
            ...(data
              ? []
              : [
                  {
                    titulo: 'Diferença',
                    num: true,
                    total: '',
                    celula: (c: (typeof caixas)[number]) => {
                      const d = diferenca(c);
                      return d === null ? 'Não contado' : fmtBRL(d);
                    },
                  },
                ]),
          ]}
        />
      )}
    </Dados>
  );
}

type Linha = { id: string; date: string; time: string; caixa: string; op: string; info: string; valor: number; cancelada: boolean };

function CaixasDetalhe() {
  const { evento, data } = useGestao();
  const { q, lidos } = useTodos('CARGA,ZERAMENTO');
  const sangrias = useQuery({
    queryKey: ['ev', evento.id, 'sangrias', data],
    queryFn: ({ signal }) => api.getSangrias(evento.id, data, signal),
  });
  const montar = (ms: Movimento[], ss: Sangria[]): Linha[] =>
    [
      ...ms.map((m) => ({
        id: `m${m.id}`,
        date: m.date,
        time: m.time,
        caixa: m.codCaixa,
        op: NOME_TIPO[m.type],
        info: [m.cardUid, detalhe(m), m.note].filter(Boolean).join(', '),
        valor: m.type === 'CARGA' ? m.amount : -m.amount,
        cancelada: m.status === 'CANCELADA',
      })),
      ...ss.map((s) => ({ id: `s${s.id}`, date: s.date, time: s.time, caixa: s.codCaixa, op: 'Sangria', info: s.reason, valor: -s.amount, cancelada: false })),
    ].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  return (
    <>
      {q.isFetching && <p className="nota nao-imprime">{lidos} lançamentos lidos. Espere terminar para imprimir.</p>}
      <Dados q={q}>
        {(ms) => (
          <Dados q={sangrias}>
            {(ss) => {
              const linhas = montar(ms, ss);
              const total = linhas.reduce((s, l) => s + (l.cancelada ? 0 : Math.round(l.valor * 100)), 0) / 100;
              return (
                <Tabela
                  nome="Lançamentos dos caixas"
                  linhas={linhas}
                  chave={(l) => l.id}
                  classe={(l) => (l.cancelada ? 'cancelada' : undefined)}
                  vazio="Sem movimento."
                  colunas={[
                    { titulo: 'Quando', total: '', celula: (l) => `${fmtData(l.date)} ${l.time}` },
                    { titulo: 'Caixa', total: '', celula: (l) => l.caixa },
                    { titulo: 'Operação', chefe: true, total: 'Saldo', celula: (l) => (l.cancelada ? `${l.op} cancelada` : l.op) },
                    { titulo: 'Histórico', total: '', celula: (l) => l.info },
                    { titulo: 'Valor', num: true, total: <b>{fmtBRL(total)}</b>, celula: (l) => fmtBRL(l.valor) },
                  ]}
                />
              );
            }}
          </Dados>
        )}
      </Dados>
    </>
  );
}
