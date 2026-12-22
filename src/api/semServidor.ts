/**
 * Enquanto VITE_API_URL não existe: listas vazias e valores zerados, para as telas abrirem.
 * Nada aqui é dado de exemplo. Com a URL configurada, este arquivo não é usado.
 */
const lista = { items: [], page: 1, pageSize: 50, total: 0 };
const venda = { bruto: 0, repasse: 0, liquido: 0 };
const evento = { id: 'sem-evento', nome: '' };

const RESPOSTAS: [RegExp, unknown][] = [
  [/^\/cliente$/, {}],
  [/^\/eventos$/, [{ ...evento, codigo: '', maxCarga: 0, maxDevolucao: 0, tempoEstorno: 0 }]],
  [/^\/(vendedores|produtos|usuarios)$/, []],
  [/^\/eventos\/[^/]+\/(dias|barracas|sangrias)$/, []],
  [/^\/eventos\/[^/]+\/(cartoes|movimentos)$/, lista],
  [
    /\/caixas$/,
    { totais: { pix: 0, debito: 0, credito: 0, dinheiro: 0, cargas: 0, estornos: 0, devolucoes: 0, sangrias: 0, saldo: 0 }, caixas: [] },
  ],
  [/\/vendas$/, { totais: venda, barracas: [], produtos: [] }],
  [/\/resumo$/, { totais: { cargas: 0, consumo: 0, devolucoes: 0, saldoCartoes: 0, repasse: 0, receita: 0 }, dias: [], turnos: [] }],
  [/^\/visitante\/eventos$/, [{ ...evento, periodo: '', situacao: 'PRE_RECARGA', saldo: 0 }]],
  [
    /^\/visitante\/eventos\/[^/]+\/cartao$/,
    { evento: { ...evento, situacao: 'PRE_RECARGA' }, uid: '', titular: '', status: 'ATIVO', saldo: 0, recargaMin: 5, recargaMax: 500 },
  ],
  [/\/cardapio$/, []],
  [/\/extrato$/, { ...lista, totalCreditos: 0, totalDebitos: 0 }],
];

/** `undefined` = sem resposta possível: a tela mostra o aviso de servidor não conectado. */
export const respostaVazia = (metodo: string, path: string) =>
  metodo === 'GET' ? RESPOSTAS.find(([r]) => r.test(path))?.[1] : undefined;
