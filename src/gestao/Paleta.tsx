import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { getCartoes } from '../api/gestao';
import { fmtBRL } from '../lib/format';
import { useAtraso } from '../lib/useAtraso';
import { TELAS, useGestao } from './contexto';

const semAcento = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
interface Item {
  id: string;
  nome: string;
  extra: string;
  ir: string;
}

export function Paleta({ fechar, busca }: { fechar: () => void; busca: string }) {
  const { evento } = useGestao();
  const nav = useNavigate();
  const ref = useRef<HTMLDialogElement>(null);
  const [texto, setTexto] = useState('');
  const [sel, setSel] = useState(0);
  const termo = useAtraso(texto.trim(), 250);
  const cartoes = useQuery({
    queryKey: ['ev', evento.id, 'cartoes', termo, 1],
    queryFn: ({ signal }) => getCartoes(evento.id, { busca: termo, page: 1 }, signal),
    enabled: termo.length >= 2,
  });
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  const base = `/gestao/${evento.id}`;
  const t = semAcento(texto.trim());
  const separa = busca ? '&' : '?';
  const itens: Item[] = [
    ...TELAS.flatMap((g) => g.itens.map((i) => ({ id: i.rota, nome: i.nome, extra: g.grupo, ir: `${base}/${i.rota}${busca}` }))),
    { id: 'evento', nome: `${evento.nome}, dias e barracas`, extra: 'Configuração', ir: `${base}/evento${busca}` },
    { id: 'nova-sangria', nome: 'Lançar sangria', extra: 'Ação', ir: `${base}/fechamento${busca}${separa}nova=sangria` },
  ].filter((i) => semAcento(i.nome).includes(t));
  if (termo.length >= 2 && termo === texto.trim()) {
    itens.unshift(
      ...(cartoes.data?.items ?? []).slice(0, 6).map((c) => ({
        id: `c${c.id}`,
        nome: `${c.uid}  ${c.holder}`,
        extra: c.status === 'BLOQUEADO' ? 'Bloqueado' : fmtBRL(c.saldo),
        ir: `${base}/cartoes/${encodeURIComponent(c.id)}${busca}`,
      })),
    );
  }
  const i = Math.min(sel, itens.length - 1);
  const abrir = (x: Item | undefined) => {
    if (!x) return;
    fechar();
    void nav(x.ir);
  };

  return (
    <dialog
      ref={ref}
      className="dialogo paleta"
      aria-label="Buscar"
      onCancel={(e) => {
        e.preventDefault();
        fechar();
      }}
      onClick={(e) => e.target === e.currentTarget && fechar()}
    >
      <input
        role="combobox"
        aria-expanded
        aria-controls="paleta-lista"
        aria-activedescendant={itens[i] ? `op-${itens[i].id}` : undefined}
        aria-label="Número do cartão, titular ou tela"
        placeholder="Número do cartão, titular ou tela"
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setSel(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') setSel(Math.min(i + 1, itens.length - 1));
          else if (e.key === 'ArrowUp') setSel(Math.max(i - 1, 0));
          else if (e.key === 'Enter') abrir(itens[i]);
          else return;
          e.preventDefault();
        }}
      />
      <ul id="paleta-lista" role="listbox" aria-label="Resultados">
        {itens.map((x, n) => (
          <li key={x.id} id={`op-${x.id}`} role="option" aria-selected={n === i} onClick={() => abrir(x)} onMouseMove={() => setSel(n)}>
            <span>{x.nome}</span>
            <small>{x.extra}</small>
          </li>
        ))}
      </ul>
      {cartoes.isFetching && <p className="nota">Buscando cartões…</p>}
      {cartoes.isError && <p className="nota">Busca de cartões falhou. Telas seguem disponíveis.</p>}
      {!itens.length && !cartoes.isFetching && <p className="nota">Nada encontrado.</p>}
    </dialog>
  );
}
