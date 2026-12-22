import type { TotaisCaixa } from '../api/schemas';
import { fmtBRL } from '../lib/format';
import { Barra } from '../ui/barra';
import { Atualizado, Dados } from '../ui/estado';
import { Tabela } from '../ui/tabela';
import { useCaixas } from './consultas';
import { useGestao } from './contexto';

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
          const formas = [
            ['PIX', t.pix],
            ['Débito', t.debito],
            ['Crédito', t.credito],
            ['Dinheiro', t.dinheiro],
          ] as const;
          return (
            <>
              <Conta t={t} />
              {t.estornos > 0 && <p className="nota">{fmtBRL(t.estornos)} em cargas canceladas, já fora da conta.</p>}
              <section>
                <h2>Por operador</h2>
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
              <section className="estreita">
                <h2>Como o público pagou</h2>
                <ul className="proporcao">
                  {formas.map(([nome, v]) => (
                    <li key={nome}>
                      <span>{nome}</span>
                      <Barra valor={v} max={t.cargas} />
                      <span className="num">{fmtBRL(v)}</span>
                      <span className="num fraco">{t.cargas > 0 ? Math.round((v / t.cargas) * 100) : 0}%</span>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          );
        }}
      </Dados>
    </>
  );
}
