/** Traços em grade de 24. Sempre ao lado de um texto, por isso escondidos do leitor de tela. */
const TRACOS = {
  resumo: 'M4 20V11M10 20V4M16 20v-6M21 20H3',
  caixas: 'M4 10h16v10H4zM7 10V4h10v6M8 14h.01M12 14h.01M16 14h.01M8 17h8',
  vendas: 'M3 9l1.5-5h15L21 9a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0M5 12v8h14v-8',
  cartoes: 'M3 6h18v12H3zM3 10h18M7 15h4',
  fechamento: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v2',
  auditoria: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13M15.5 15.5L21 21M8 9h5M8 12h3',
  relatorios: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h6',
  evento: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  barracas: 'M4 10h16v10H4zM4 10l3-6h10l3 6M10 20v-5h4v5',
  conferencia: 'M9 5H5v16h14V5h-4M9 3h6v4H9zM8.5 14l2.5 2.5 4.5-5',
  organizador: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0',
  menu: 'M4 7h16M4 12h16M4 17h16',
  busca: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13M15.5 15.5L21 21',
  recarga: 'M12 5v14M5 12h14',
  pagar: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2',
  cardapio: 'M5 3v5a3 3 0 0 0 6 0V3M8 3v18M17 21V3c-2.5 1.5-3 5-3 9h3',
  extrato: 'M7 4v15M7 4L3.5 7.5M7 4l3.5 3.5M17 20V5M17 20l-3.5-3.5M17 20l3.5-3.5',
} as const;
export type NomeIcone = keyof typeof TRACOS;

export function Icone({ nome }: { nome: NomeIcone }) {
  return (
    <svg className="icone" viewBox="0 0 24 24" aria-hidden="true">
      <path d={TRACOS[nome]} />
    </svg>
  );
}
