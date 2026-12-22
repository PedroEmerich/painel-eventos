import { useState } from 'react';
import { fmtBRL } from '../lib/format';
import { Barra } from '../ui/barra';
import { Atualizado, Dados } from '../ui/estado';
import { Barras } from '../ui/graficos';
import { Tabela } from '../ui/tabela';
import { useVendas } from './consultas';
import { useGestao } from './contexto';
import { maisVendidos } from './Resumo';

export default function Vendas() {
  const { data } = useGestao();
  const q = useVendas(data, true);
  const [boothId, setBoothId] = useState('');
  return (
    <>
      <div className="titulo">
        <h1>Vendas</h1>
        <Atualizado q={q} />
      </div>
      <Dados q={q}>
        {(d) => {
          const atual = d.barracas.find((b) => b.boothId === boothId);
          const t = atual ?? d.totais;
          const produtos = d.produtos.filter((p) => !atual || p.boothId === atual.boothId).sort((a, b) => b.bruto - a.bruto);
          const unidades = produtos.reduce((s, p) => s + p.qty, 0);
          return (
            <>
              <dl className="conta">
                <div>
                  <dt>Vendido</dt>
                  <dd>{fmtBRL(t.bruto)}</dd>
                </div>
                <div data-op="−">
                  <dt>Repasse</dt>
                  <dd>{fmtBRL(t.repasse)}</dd>
                </div>
                <div data-op="=" className="conta-saldo">
                  <dt>Fica no evento</dt>
                  <dd>{fmtBRL(t.liquido)}</dd>
                </div>
              </dl>
              <div className="duas">
                <section>
                  <h2>Quem mais vendeu</h2>
                  <Barras
                    vazio="As barracas aparecem na primeira venda."
                    linhas={d.barracas
                      .filter((b) => b.bruto > 0)
                      .sort((a, b) => b.bruto - a.bruto)
                      .map((b) => ({
                        id: b.boothId,
                        nome: b.nome,
                        partes: [
                          { nome: 'Repasse', cor: 1, valor: b.repasse },
                          { nome: 'Fica no evento', cor: 2, valor: b.liquido },
                        ],
                      }))}
                  />
                </section>
                <section>
                  <h2>Mais vendidos {atual ? `de ${atual.nome}` : 'do evento'}</h2>
                  <Barras
                    vazio="Os produtos aparecem na primeira venda."
                    linhas={maisVendidos(produtos, 6).map((p) => ({
                      id: p.id,
                      nome: p.descr,
                      partes: [{ nome: `${p.qty} unidades`, cor: 1, valor: p.bruto }],
                    }))}
                  />
                </section>
              </div>
              <section>
                <h2>Barracas</h2>
                <p className="nota">Toque em uma barraca para ver só os produtos dela.</p>
                <Tabela
                  nome="Vendas por barraca"
                  linhas={[...d.barracas].sort((a, b) => b.bruto - a.bruto)}
                  chave={(b) => b.boothId}
                  classe={(b) => (b.boothId === boothId ? 'marcada' : undefined)}
                  vazio="Nenhuma barraca neste evento."
                  colunas={[
                    {
                      titulo: 'Barraca',
                      chefe: true,
                      celula: (b) => (
                        <button
                          type="button"
                          className="btn-linha"
                          aria-pressed={b.boothId === boothId}
                          onClick={() => setBoothId(b.boothId === boothId ? '' : b.boothId)}
                        >
                          {b.nome}
                        </button>
                      ),
                    },
                    { titulo: 'Vendido', num: true, celula: (b) => fmtBRL(b.bruto) },
                    { titulo: 'Repasse', num: true, celula: (b) => fmtBRL(b.repasse) },
                    { titulo: 'Fica no evento', num: true, celula: (b) => <b>{fmtBRL(b.liquido)}</b> },
                  ]}
                />
              </section>
              <section>
                <div className="titulo">
                  <h2>Produtos {atual ? `de ${atual.nome}` : 'de todas as barracas'}</h2>
                  {atual && (
                    <button type="button" className="btn" onClick={() => setBoothId('')}>
                      Ver todas
                    </button>
                  )}
                </div>
                <Tabela
                  nome="Vendas por produto"
                  linhas={produtos}
                  chave={(p) => `${p.boothId}/${p.productId}`}
                  vazio="Nenhuma venda nesta data."
                  colunas={[
                    { titulo: 'Produto', chefe: true, total: 'Total', celula: (p) => p.descr },
                    { titulo: 'Barraca', total: '', celula: (p) => p.barraca },
                    { titulo: 'Qtd', num: true, total: unidades, celula: (p) => p.qty },
                    { titulo: 'Unitário', num: true, total: '', celula: (p) => fmtBRL(p.unitPrice) },
                    { titulo: 'Total', num: true, total: <b>{fmtBRL(t.bruto)}</b>, celula: (p) => <b>{fmtBRL(p.bruto)}</b> },
                    {
                      titulo: 'Participação',
                      total: '',
                      celula: (p) => (
                        <span className="participa">
                          <Barra valor={p.bruto} max={t.bruto} />
                          {t.bruto > 0 ? Math.round((p.bruto / t.bruto) * 100) : 0}%
                        </span>
                      ),
                    },
                  ]}
                />
              </section>
            </>
          );
        }}
      </Dados>
    </>
  );
}
