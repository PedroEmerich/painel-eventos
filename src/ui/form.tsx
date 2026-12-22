import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError } from '../lib/http';

/** randomUUID só existe em HTTPS. Painel em rede local roda em HTTP. */
function novaChave() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(b, (n) => n.toString(16).padStart(2, '0')).join('');
}

export class CampoInvalido extends Error {
  constructor(readonly campos: Record<string, string>) {
    super('Revise os campos marcados.');
  }
}

/** Leitura curta de FormData. */
export function ler(f: FormData) {
  return {
    t: (k: string) => String(f.get(k) ?? '').trim(),
    /** Senha: sem aparar espaços. */
    bruto: (k: string) => String(f.get(k) ?? ''),
    b: (k: string) => f.get(k) !== null,
  };
}
export type Leitor = ReturnType<typeof ler>;

/**
 * Mesmo conteúdo reenviado = mesma chave, então o backend não lança em dobro
 * quando a primeira resposta se perde. Conteúdo novo = chave nova.
 */
export function useIdempotencia() {
  const ultima = useRef({ corpo: '', chave: '' });
  const chave = useCallback((corpo: unknown) => {
    const c = JSON.stringify(corpo);
    if (ultima.current.corpo !== c) ultima.current = { corpo: c, chave: novaChave() };
    return ultima.current.chave;
  }, []);
  const concluir = useCallback(() => {
    ultima.current = { corpo: '', chave: '' };
  }, []);
  return { chave, concluir };
}

export function useEnvio(enviar: (v: Leitor) => Promise<unknown>) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [campos, setCampos] = useState<Record<string, string>>({});
  const trava = useRef(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (trava.current) return;
    const form = e.currentTarget;
    trava.current = true;
    setEnviando(true);
    setErro('');
    setCampos({});
    try {
      await enviar(ler(new FormData(form)));
    } catch (x) {
      if (x instanceof ApiError || x instanceof CampoInvalido) {
        setErro(x.message);
        setCampos(x.campos);
        const primeiro = Object.keys(x.campos)[0];
        const alvo = primeiro ? form.elements.namedItem(primeiro) : null;
        if (alvo instanceof HTMLElement) alvo.focus();
      } else {
        console.error(x);
        setErro('Algo falhou nesta tela. Recarregue a página.');
      }
    } finally {
      trava.current = false;
      setEnviando(false);
    }
  };
  return { onSubmit, enviando, erro, campos };
}

interface DialogoProps {
  titulo: string;
  acao: string;
  perigo?: boolean;
  /** Rejeitou = o diálogo fica aberto com o erro. Resolveu = fecha. */
  enviar: (v: Leitor) => Promise<unknown>;
  fechar: () => void;
  children: ReactNode | ((erros: Record<string, string>) => ReactNode);
}

/** Monte só quando for abrir: cada abertura começa limpa. */
export function Dialogo({ titulo, acao, perigo, enviar, fechar, children }: DialogoProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { onSubmit, enviando, erro, campos } = useEnvio(async (v) => {
    await enviar(v);
    fechar();
  });
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="dialogo"
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault();
        if (!enviando) fechar();
      }}
    >
      <form onSubmit={onSubmit}>
        <h2>{titulo}</h2>
        <div className="dialogo-corpo">{typeof children === 'function' ? children(campos) : children}</div>
        {erro && (
          <p className="erro-caixa" role="alert">
            {erro}
          </p>
        )}
        <div className="dialogo-pe">
          <button type="button" className="btn" onClick={fechar} disabled={enviando}>
            Voltar
          </button>
          <button type="submit" className={perigo ? 'btn btn-perigo' : 'btn btn-forte'} disabled={enviando}>
            {enviando ? 'Enviando…' : acao}
          </button>
        </div>
      </form>
    </dialog>
  );
}
