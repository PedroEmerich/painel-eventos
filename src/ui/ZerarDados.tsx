import { useQueryClient } from '@tanstack/react-query';

/** Só aparece sem servidor. Desfaz o que foi lançado nos dados fictícios. */
export function ZerarDados() {
  const qc = useQueryClient();
  // Com servidor, o import abaixo sai do pacote junto com os dados.
  if (import.meta.env.VITE_API_URL) return null;
  return (
    <div className="desligado">
      <span>
        <i className="ponto ponto-erro" /> Dados fictícios
      </span>
      <button
        type="button"
        className="btn-texto"
        onClick={async () => {
          (await import('../demo/api')).recomecar();
          await qc.invalidateQueries();
        }}
      >
        Zerar dados
      </button>
    </div>
  );
}
