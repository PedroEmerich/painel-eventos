import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getResumo } from '../api/gestao';
import { fmtBRL, fmtData } from '../lib/format';
import { Barra } from '../ui/barra';
import { Dados } from '../ui/estado';
import { Tabela } from '../ui/tabela';
import { useCaixas, useVendas } from './consultas';
import { useGestao } from './contexto';

export default function Resumo() {
  const { evento, data } = useGestao();
  const q = useQuery({
    queryKey: ['ev', evento.id, 'resumo', data],
    queryFn: ({ signal }) => getResumo(evento.id, data, signal),
    placeholderData: keepPreviousData,
  });
  const vendas = useVendas(data);
  const caixas = useCaixas(data);
  return (
    <>
      <h1>Resumo</h1>
      <Dados q={q}>
        {({ totais: t, dias, turnos }) => {
          const max = Math.max(...dias.flatMap((d) => [d.cargas, d.vendas]), 0);
          return (
            <>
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
              <p className="nota">
                Do consumo, {fmtBRL(t.repasse)} vão para as barracas e <b>{fmtBRL(t.receita)}</b> ficam no evento.
              </p>
              <div className="duas">
                <section>
                  <h2>Cargas e consumo por dia</h2>
                  <p className="legenda">
                    <span>
                      <i className="serie1" /> Cargas
                    </span>
                    <span>
                      <i className="serie2" /> Consumo
                    </span>
                  </p>
                  {dias.length ? (
                    <ul className="por-dia">
                      {dias.map((d) => (
                        <li key={d.date} title={`${fmtData(d.date)}: cargas ${fmtBRL(d.cargas)}, consumo ${fmtBRL(d.vendas)}`}>
                          <b>{fmtData(d.date)}</b>
                          <span className="so-leitor">Cargas</span>
                          <Barra valor={d.cargas} max={max} />
                          <span className="num">{fmtBRL(d.cargas)}</span>
                          <span className="so-leitor">Consumo</span>
                          <Barra valor={d.vendas} max={max} serie={2} />
                          <span className="num">{fmtBRL(d.vendas)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="nota">Sem movimento.</p>
                  )}
                </section>
                <section>
                  <h2>Por turno</h2>
                  <Tabela
                    nome="Movimento por turno"
                    linhas={turnos}
                    chave={(x) => x.turno}
                    vazio="Sem movimento."
                    colunas={[
                      { titulo: 'Turno', chefe: true, celula: (x) => x.turno },
                      { titulo: 'Cargas', num: true, celula: (x) => fmtBRL(x.cargas) },
                      { titulo: 'Consumo', num: true, celula: (x) => fmtBRL(x.vendas) },
                    ]}
                  />
                </section>
              </div>
            </>
          );
        }}
      </Dados>
      <div className="duas">
        <section>
          <h2>Produtos que mais venderam</h2>
          <Dados q={vendas}>
            {(d) => {
              // O mesmo produto pode estar em várias barracas.
              const soma = new Map<string, { id: string; descr: string; qty: number; bruto: number }>();
              for (const p of d.produtos) {
                const x = soma.get(p.productId) ?? { id: p.productId, descr: p.descr, qty: 0, bruto: 0 };
                x.qty += p.qty;
                x.bruto += p.bruto;
                soma.set(p.productId, x);
              }
              const top = [...soma.values()].sort((a, b) => b.bruto - a.bruto).slice(0, 10);
              return (
                <Tabela
                  nome="Produtos mais vendidos"
                  linhas={top}
                  chave={(p) => p.id}
                  vazio="Nenhuma venda."
                  colunas={[
                    { titulo: 'Produto', chefe: true, celula: (p) => p.descr },
                    { titulo: 'Qtd', num: true, celula: (p) => p.qty },
                    { titulo: 'Vendido', num: true, celula: (p) => <b>{fmtBRL(p.bruto)}</b> },
                  ]}
                />
              );
            }}
          </Dados>
        </section>
        <section>
          <h2>Caixas que mais carregaram</h2>
          <Dados q={caixas}>
            {(d) => (
              <Tabela
                nome="Caixas por volume"
                linhas={[...d.caixas].sort((a, b) => b.cargas - a.cargas).slice(0, 10)}
                chave={(c) => c.userId}
                vazio="Nenhuma carga."
                colunas={[
                  { titulo: 'Caixa', chefe: true, celula: (c) => <><b>{c.codCaixa}</b> {c.nome}</> },
                  { titulo: 'Cargas', num: true, celula: (c) => <b>{fmtBRL(c.cargas)}</b> },
                ]}
              />
            )}
          </Dados>
        </section>
      </div>
    </>
  );
}
