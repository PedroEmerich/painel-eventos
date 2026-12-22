import type { TotaisCaixa } from '../api/schemas';
import { fmtBRL } from '../lib/format';
import { Atualizado, Dados } from '../ui/estado';
import { Barras, Rosca } from '../ui/graficos';
import { Tabela } from '../ui/tabela';
import { useCaixas } from './consultas';
import { useGestao } from './contexto';
import { formasDe } from './Resumo';

/** A conta do caixa, escrita como conta. */
export function Conta({ t }: { t: TotaisCaixa }) {
  return (
    <dl className="conta">
      <div>
        <dt>Cargas</dt>
        <dd>{fmtBRL(t.cargas)}</dd>
      </div>
      <div data-op="−">
        <dt>Devoluções</dt>
        <dd>{fmtBRL(t.devolucoes)}</dd>
      </div>
      <div data-op="−">
        <dt>Sangrias</dt>
        <dd>{fmtBRL(t.sangrias)}</dd>
      </div>
      <div data-op="=" className="conta-saldo">
        <dt>Saldo em caixa</dt>
        <dd>{fmtBRL(t.saldo)}</dd>
      </div>
    </dl>
  );
}

export default function Caixas() {
  const { data } = useGestao();
  const q = useCaixas(data, true);
  return (
    <>
      <div className="titulo">
        <h1>Caixas</h1>
        <Atualizado q={q} />
      </div>
      <Dados q={q}>
        {({ totais: t, caixas }) => {
          return (
            <>
              <Conta t={t} />
              {t.estornos > 0 && <p className="nota">{fmtBRL(t.estornos)} em cargas canceladas, já fora da conta.</p>}
              <div className="duas">
                <section>
                  <h2>Cargas por operador</h2>
                  <Barras
                    vazio="Os operadores aparecem na primeira carga."
                    linhas={caixas
                      .filter((c) => c.cargas > 0)
                      .sort((a, b) => b.cargas - a.cargas)
                      .map((c) => ({ id: c.userId, nome: <><b>{c.codCaixa}</b> {c.nome}</>, partes: formasDe(c) }))}
                  />
                </section>
                <section>
                  <h2>Como o público pagou</h2>
                  <Rosca titulo="Cargas" fatias={formasDe(t)} />
                </section>
              </div>
              <section>
                <h2>A conta de cada caixa</h2>
                <Tabela
                  nome="Caixas por operador"
                  linhas={caixas}
                  chave={(c) => c.userId}
                  vazio="Nenhum caixa com movimento nesta data."
                  colunas={[
                    { titulo: 'Caixa', chefe: true, total: 'Total', celula: (c) => <><b>{c.codCaixa}</b> {c.nome}</> },
                    { titulo: 'PIX', num: true, total: fmtBRL(t.pix), celula: (c) => fmtBRL(c.pix) },
                    { titulo: 'Débito', num: true, total: fmtBRL(t.debito), celula: (c) => fmtBRL(c.debito) },
                    { titulo: 'Crédito', num: true, total: fmtBRL(t.credito), celula: (c) => fmtBRL(c.credito) },
                    { titulo: 'Dinheiro', num: true, total: fmtBRL(t.dinheiro), celula: (c) => fmtBRL(c.dinheiro) },
                    { titulo: 'Cargas', num: true, total: fmtBRL(t.cargas), celula: (c) => fmtBRL(c.cargas) },
                    { titulo: 'Canceladas', num: true, larga: true, total: fmtBRL(t.estornos), celula: (c) => fmtBRL(c.estornos) },
                    { titulo: 'Devoluções', num: true, total: fmtBRL(t.devolucoes), celula: (c) => fmtBRL(c.devolucoes) },
                    { titulo: 'Sangrias', num: true, total: fmtBRL(t.sangrias), celula: (c) => fmtBRL(c.sangrias) },
                    { titulo: 'Saldo', num: true, total: <b>{fmtBRL(t.saldo)}</b>, celula: (c) => <b>{fmtBRL(c.saldo)}</b> },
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
