import type { UseQueryResult } from '@tanstack/react-query';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { API_URL } from '../lib/config';
import { ApiError } from '../lib/http';

export function Esqueleto({ linhas = 5 }: { linhas?: number }) {
  const [lento, setLento] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLento(true), 4000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="esqueleto" role="status" aria-label="Carregando">
      {Array.from({ length: linhas }, (_, i) => (
        <span key={i} />
      ))}
      {lento && <p>O servidor está lento. Ainda buscando.</p>}
    </div>
  );
}

export function Falha({ erro, tentar }: { erro: unknown; tentar?: () => void }) {
  const msg = erro instanceof ApiError ? erro.message : 'Não foi possível carregar.';
  return (
    <div className="falha" role="alert">
      <p>{msg}</p>
      {tentar && (
        <button type="button" className="btn" onClick={tentar}>
          Tentar de novo
        </button>
      )}
    </div>
  );
}

export function Vazio({ children }: { children: ReactNode }) {
  return <div className="vazio">{children}</div>;
}

interface Props<T> {
  q: UseQueryResult<T>;
  linhas?: number;
  children: (dados: T) => ReactNode;
}
/** Erro com dado antigo na tela: mostra os dois, nunca some com o número. */
export function Dados<T>({ q, linhas, children }: Props<T>) {
  if (q.data === undefined) {
    return q.isError ? <Falha erro={q.error} tentar={() => void q.refetch()} /> : <Esqueleto {...(linhas && { linhas })} />;
  }
  return (
    <>
      {q.isError && <Falha erro={q.error} tentar={() => void q.refetch()} />}
      <div className={q.isPlaceholderData ? 'trocando' : undefined} aria-busy={q.isPlaceholderData}>
        {children(q.data)}
      </div>
    </>
  );
}

export function Atualizado({ q }: { q: UseQueryResult<unknown> }) {
  if (!q.dataUpdatedAt || !API_URL) return null;
  const h = new Date(q.dataUpdatedAt).toLocaleTimeString('pt-BR');
  return (
    <button type="button" className="btn-texto atualizado" onClick={() => void q.refetch()} title="Atualizar agora">
      <i className={q.isError ? 'ponto ponto-erro' : 'ponto'} />
      {q.isError ? `Parado desde ${h}` : `Atualizado às ${h}`}
    </button>
  );
}

export function SemInternet() {
  const online = useSyncExternalStore(
    (f) => {
      addEventListener('online', f);
      addEventListener('offline', f);
      return () => {
        removeEventListener('online', f);
        removeEventListener('offline', f);
      };
    },
    () => navigator.onLine,
  );
  return online ? null : (
    <p className="sem-internet" role="alert">
      Sem internet. Os números na tela podem estar velhos.
    </p>
  );
}

export function Paginacao({ page, pageSize, total, ir }: { page: number; pageSize: number; total: number; ir: (p: number) => void }) {
  const paginas = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const de = (page - 1) * pageSize + 1;
  return (
    <nav className="paginacao" aria-label="Páginas">
      <span>
        {de} a {Math.min(total, page * pageSize)} de {total}
      </span>
      {paginas > 1 && (
        <>
          <button type="button" className="btn" disabled={page <= 1} onClick={() => ir(page - 1)}>
            Anterior
          </button>
          <button type="button" className="btn" disabled={page >= paginas} onClick={() => ir(page + 1)}>
            Próxima
          </button>
        </>
      )}
    </nav>
  );
}
