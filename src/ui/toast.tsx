import { useSyncExternalStore } from 'react';

interface Aviso {
  id: number;
  texto: string;
  erro: boolean;
}
let avisos: Aviso[] = [];
let seq = 0;
const ouvintes = new Set<() => void>();
const mudar = (v: Aviso[]) => {
  avisos = v;
  ouvintes.forEach((f) => f());
};
const fechar = (id: number) => mudar(avisos.filter((a) => a.id !== id));

export function avisar(texto: string, erro = false) {
  const id = ++seq;
  mudar([...avisos.slice(-2), { id, texto, erro }]);
  // Erro fica até fechar: some rápido demais para ler no balcão.
  if (!erro) setTimeout(() => fechar(id), 3500);
}

export function Avisos() {
  const lista = useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => avisos,
  );
  return (
    <div className="avisos" role="status" aria-live="polite">
      {lista.map((a) => (
        <div key={a.id} className={a.erro ? 'aviso aviso-erro' : 'aviso'}>
          <span>{a.texto}</span>
          <button type="button" onClick={() => fechar(a.id)} aria-label="Fechar aviso">
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
