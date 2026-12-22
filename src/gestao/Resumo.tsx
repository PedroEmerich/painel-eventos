import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getResumo } from '../api/gestao';
import type { TotaisCaixa, Vendas } from '../api/schemas';
import { INTERVALO_AO_VIVO_MS } from '../lib/config';
import { fmtBRL, fmtDiaMes } from '../lib/format';
import { Atualizado, Dados } from '../ui/estado';
import { Barras, Grafico, Rosca, type Fatia } from '../ui/graficos';
import { Tabela } from '../ui/tabela';
import { useCaixas, useVendas } from './consultas';
import { useGestao } from './contexto';

export const formasDe = (t: Pick<TotaisCaixa, 'pix' | 'debito' | 'credito' | 'dinheiro'>): Fatia[] => [
  { nome: 'PIX', cor: 1, valor: t.pix },
  { nome: 'Débito', cor: 2, valor: t.debito },
  { nome: 'Crédito', cor: 3, valor: t.credito },
  { nome: 'Dinheiro', cor: 4, valor: t.dinheiro },
];

/** O mesmo produto pode estar em várias barracas. */
export function maisVendidos(produtos: Vendas['produtos'], quantos: number) {
  const m = new Map<string, { id: string; descr: string; qty: number; bruto: number }>();
  for (const p of produtos) {
    const x = m.get(p.productId) ?? { id: p.productId, descr: p.descr, qty: 0, bruto: 0 };
    x.qty += p.qty;
    x.bruto += p.bruto;
    m.set(p.productId, x);
  }
  return [...m.values()].sort((a, b) => b.bruto - a.bruto).slice(0, quantos);
}

export default function Resumo() {
  const { evento, data } = useGestao();
  const q = useQuery({
    queryKey: ['ev', evento.id, 'resumo', data],
    queryFn: ({ signal }) => getResumo(evento.id, data, signal),
    placeholderData: keepPreviousData,
    refetchInterval: INTERVALO_AO_VIVO_MS,
  });
  const vendas = useVendas(data, true);
  const caixas = useCaixas(data, true);
  return (
    <>
      <div className="titulo">
        <h1>Visão geral</h1>
        <Atualizado q={q} />
      </div>
      <Dados q={q}>
        {({ totais: t }) => (
          <dl className="conta">
            <div>
              <dt>Cargas</dt>
              <dd>{fmtBRL(t.cargas)}</dd>
            </div>
            <div data-op="−">
              <dt>Consumo</dt>
              <dd>{fmtBRL(t.consumo)}</dd>
            </div>
            <div data-op="−">
              <dt>Devoluções</dt>
              <dd>{fmtBRL(t.devolucoes)}</dd>
            </div>
            <div data-op="=" className="conta-saldo">
              <dt>Parado nos cartões</dt>
              <dd>{fmtBRL(t.saldoCartoes)}</dd>
            </div>
          </dl>
        )}
      </Dados>
      <div className="grade-larga">
        <section>
          <h2>Cargas e consumo</h2>
          <Dados q={q}>
            {({ dias, horas }) => {
              // Por hora mostra o pico. Sem esse dado no servidor, mostra por dia.
              const pontos = horas.length
                ? horas.map((h) => ({ ...h, r: data ? h.hora : `${fmtDiaMes(h.date)} ${h.hora.slice(0, 2)}h` }))
                : dias.map((d) => ({ ...d, r: fmtDiaMes(d.date) }));
              return (
                <Grafico
                  tipo={horas.length ? 'linhas' : 'colunas'}
                  nome={horas.length ? 'Cargas e consumo por hora' : 'Cargas e consumo por dia'}
                  rotulos={pontos.map((p) => p.r)}
                  series={[
                    { nome: 'Cargas', cor: 1, valores: pontos.map((p) => p.cargas) },
                    { nome: 'Consumo', cor: 2, valores: pontos.map((p) => p.vendas) },
                  ]}
                />
              );
            }}
          </Dados>
        </section>
        <section>
          <h2>Como o público pagou</h2>
          <Dados q={caixas}>{(d) => <Rosca titulo="Cargas" fatias={formasDe(d.totais)} />}</Dados>
        </section>
      </div>
      <div className="duas">
        <section>
          <h2>Barracas</h2>
          <Dados q={vendas}>
            {(d) => (
              <Barras
                vazio="As barracas aparecem na primeira venda."
                linhas={d.barracas
                  .filter((b) => b.bruto > 0)
                  .sort((a, b) => b.bruto - a.bruto)
                  .slice(0, 8)
                  .map((b) => ({
                    id: b.boothId,
                    nome: b.nome,
                    partes: [
                      { nome: 'Repasse', cor: 1, valor: b.repasse },
                      { nome: 'Fica no evento', cor: 2, valor: b.liquido },
                    ],
                  }))}
              />
            )}
          </Dados>
        </section>
        <section>
          <h2>Produtos que mais venderam</h2>
          <Dados q={vendas}>
            {(d) => (
              <Barras
                vazio="Os produtos aparecem na primeira venda."
                linhas={maisVendidos(d.produtos, 8).map((p) => ({
                  id: p.id,
                  nome: (
                    <>
                      {p.descr} <small className="fraco">{p.qty} un.</small>
                    </>
                  ),
                  partes: [{ nome: 'Vendido', cor: 1, valor: p.bruto }],
                }))}
              />
            )}
          </Dados>
        </section>
        <section>
          <h2>Dia e noite</h2>
          <Dados q={q}>
            {({ turnos }) => (
              <Tabela
                nome="Movimento por turno"
                linhas={turnos}
                chave={(x) => x.turno}
                vazio="Sem movimento ainda."
                colunas={[
                  { titulo: 'Turno', chefe: true, celula: (x) => x.turno },
                  { titulo: 'Cargas', num: true, celula: (x) => fmtBRL(x.cargas) },
                  { titulo: 'Consumo', num: true, celula: (x) => fmtBRL(x.vendas) },
                ]}
              />
            )}
          </Dados>
        </section>
        <section>
          <h2>Do consumo, quem fica com quanto</h2>
          <Dados q={q}>
            {({ totais: t }) => (
              <Rosca
                titulo="Consumo"
                fatias={[
                  { nome: 'Barracas', cor: 1, valor: t.repasse },
                  { nome: 'Evento', cor: 2, valor: t.receita },
                ]}
              />
            )}
          </Dados>
        </section>
      </div>
    </>
  );
}
