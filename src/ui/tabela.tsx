import type { ReactNode } from 'react';

export interface Coluna<T> {
  titulo: string;
  num?: boolean;
  /** Vira o título do bloco no celular. */
  chefe?: boolean;
  /** Só faz sentido em tela larga. */
  larga?: boolean;
  celula: (l: T) => ReactNode;
  total?: ReactNode;
}
interface Props<T> {
  nome: string;
  colunas: Coluna<T>[];
  linhas: T[];
  chave: (l: T) => string;
  classe?: (l: T) => string | undefined;
  vazio?: ReactNode;
}

/** Tela larga: tabela. Celular: cada linha vira bloco com rótulo e valor. */
export function Tabela<T>({ nome, colunas, linhas, chave, classe, vazio = 'Nada por aqui.' }: Props<T>) {
  if (!linhas.length) return <div className="vazio">{vazio}</div>;
  const cls = (c: Coluna<T>) => [c.num && 'num', c.chefe && 'chefe', c.larga && 'larga'].filter(Boolean).join(' ') || undefined;
  const temTotal = colunas.some((c) => c.total !== undefined);
  // Papéis explícitos: display:block no celular apagaria a semântica de tabela.
  return (
    <div className="tabela-rolagem" tabIndex={0} role="region" aria-label={nome}>
      <table role="table" className="tabela">
        <thead role="rowgroup">
          <tr role="row">
            {colunas.map((c) => (
              <th key={c.titulo} role="columnheader" scope="col" className={cls(c)}>
                {c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {linhas.map((l) => (
            <tr key={chave(l)} role="row" className={classe?.(l)}>
              {colunas.map((c) => (
                <td key={c.titulo} role="cell" data-rotulo={c.titulo} className={cls(c)}>
                  <span className="cel">{c.celula(l)}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {temTotal && (
          <tfoot role="rowgroup">
            <tr role="row">
              {colunas.map((c) => (
                <td key={c.titulo} role="cell" data-rotulo={c.titulo} className={cls(c)}>
                  <span className="cel">{c.total}</span>
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
