import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { mascaraDinheiro, fmtDecimal } from '../lib/format';

interface Base {
  label: string;
  dica?: ReactNode;
  erro?: string | undefined;
}

function Moldura({ id, label, dica, erro, children }: Base & { id: string; children: ReactNode }) {
  return (
    <div className="campo">
      <label htmlFor={id}>{label}</label>
      {children}
      {erro ? (
        <p id={`${id}-d`} className="campo-erro">
          {erro}
        </p>
      ) : dica ? (
        <p id={`${id}-d`} className="campo-dica">
          {dica}
        </p>
      ) : null}
    </div>
  );
}

type TextoProps = Base & Omit<ComponentProps<'input'>, 'id'> & { mascara?: (t: string) => string };

export function Texto({ label, dica, erro, mascara, onChange, ...p }: TextoProps) {
  const id = useId();
  return (
    <Moldura id={id} label={label} dica={dica} erro={erro}>
      <input
        id={id}
        autoComplete="off"
        aria-invalid={erro ? true : undefined}
        aria-describedby={dica || erro ? `${id}-d` : undefined}
        {...p}
        onChange={(e) => {
          if (mascara) e.target.value = mascara(e.target.value);
          onChange?.(e);
        }}
      />
    </Moldura>
  );
}

/** Digita em centavos. Leia com `lerDinheiro`. */
export function Dinheiro({ valor, ...p }: Omit<TextoProps, 'mascara' | 'defaultValue'> & { valor?: number | undefined }) {
  return (
    <Texto
      inputMode="numeric"
      placeholder="0,00"
      {...p}
      mascara={mascaraDinheiro}
      {...(valor !== undefined && { defaultValue: fmtDecimal(valor) })}
    />
  );
}

export function Escolha({ label, dica, erro, children, ...p }: Base & Omit<ComponentProps<'select'>, 'id'>) {
  const id = useId();
  return (
    <Moldura id={id} label={label} dica={dica} erro={erro}>
      <select id={id} aria-invalid={erro ? true : undefined} aria-describedby={dica || erro ? `${id}-d` : undefined} {...p}>
        {children}
      </select>
    </Moldura>
  );
}

export function Marcar({ label, ...p }: { label: string } & Omit<ComponentProps<'input'>, 'type'>) {
  return (
    <label className="marcar">
      <input type="checkbox" {...p} />
      <span>{label}</span>
    </label>
  );
}

export function Senha({ label, ...p }: TextoProps) {
  const [ver, setVer] = useState(false);
  return (
    <div className="senha">
      <Texto label={label} {...p} type={ver ? 'text' : 'password'} />
      <button type="button" className="btn-texto" aria-pressed={ver} onClick={() => setVer(!ver)}>
        {ver ? 'Ocultar senha' : 'Mostrar senha'}
      </button>
    </div>
  );
}

const LOGO_MAX = 300 * 1024;
/** Envia a imagem como data URL no campo `logo`, igual ao cadastro de origem. */
export function Logo({ valor, name = 'logo' }: { valor: string; name?: string }) {
  const id = useId();
  const [src, setSrc] = useState(valor);
  const [erro, setErro] = useState('');
  return (
    <div className="campo campo-logo">
      <label htmlFor={id}>Logo</label>
      <div>
        {src && <img src={src} alt="Logo atual" />}
        <input
          id={id}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (f.size > LOGO_MAX) {
              e.target.value = '';
              setErro('Imagem maior que 300 KB. Escolha uma menor.');
              return;
            }
            setErro('');
            const r = new FileReader();
            r.onload = () => setSrc(String(r.result));
            r.onerror = () => setErro('Não foi possível ler a imagem.');
            r.readAsDataURL(f);
          }}
        />
        <input type="hidden" name={name} value={src} />
      </div>
      {erro && (
        <p className="campo-erro" role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}
