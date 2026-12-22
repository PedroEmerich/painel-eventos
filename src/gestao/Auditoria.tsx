import { useSearchParams } from 'react-router';
import { useEffect, useState } from 'react';
import { useAtraso } from '../lib/useAtraso';
import { Escolha, Texto } from '../ui/campos';
import { Dados, Paginacao } from '../ui/estado';
import { Tabela } from '../ui/tabela';
import { useMovimentos } from './consultas';
import { useGestao } from './contexto';
import { classeMovimento, colunasMovimento, useAcoesMovimento } from './movimento';

/** Filtros moram na URL: dá para mandar o link para outra pessoa. */
export default function Auditoria() {
  const { data } = useGestao();
  const [params, setParams] = useSearchParams();
  const type = params.get('tipo') ?? '';
  const status = params.get('situacao') ?? '';
  const naUrl = params.get('busca') ?? '';
  const page = Math.max(1, Number.parseInt(params.get('pagina') ?? '1', 10) || 1);
  const [texto, setTexto] = useState(naUrl);
  const busca = useAtraso(texto.trim());
  const { coluna, dialogo } = useAcoesMovimento();

  const mudar = (k: string, v: string) =>
    setParams(
      (p) => {
        if (v) p.set(k, v);
        else p.delete(k);
        if (k !== 'pagina') p.delete('pagina');
        return p;
      },
      { replace: true },
    );
  useEffect(() => {
    if (busca !== naUrl) mudar('busca', busca);
    // Só o texto digitado escreve na URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca]);

  const q = useMovimentos({ data, type: type || 'CARGA,VENDA', status, busca: naUrl, page });
  const colunas = [...colunasMovimento];
  colunas.splice(1, 0, {
    titulo: 'Cartão',
    celula: (m) => (
      <>
        <b>{m.cardUid}</b> <small className="bloco fraco">{m.holder}</small>
      </>
    ),
  });
  return (
    <>
      <h1>Auditoria</h1>
      <div className="filtros">
        <Texto label="Cartão, titular, barraca ou caixa" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <Escolha label="Tipo" value={type} onChange={(e) => mudar('tipo', e.target.value)}>
          <option value="">Cargas e vendas</option>
          <option value="CARGA">Só cargas</option>
          <option value="VENDA">Só vendas</option>
        </Escolha>
        <Escolha label="Situação" value={status} onChange={(e) => mudar('situacao', e.target.value)}>
          <option value="">Todas</option>
          <option value="ATIVA">Ativas</option>
          <option value="CANCELADA">Canceladas</option>
        </Escolha>
      </div>
      <Dados q={q} linhas={10}>
        {(d) => (
          <>
            <Tabela
              nome="Lançamentos"
              linhas={d.items}
              chave={(m) => m.id}
              classe={classeMovimento}
              vazio="Nenhum lançamento com esses filtros."
              colunas={[...colunas, coluna]}
            />
            <Paginacao {...d} ir={(p) => mudar('pagina', String(p))} />
          </>
        )}
      </Dados>
      {dialogo}
    </>
  );
}
