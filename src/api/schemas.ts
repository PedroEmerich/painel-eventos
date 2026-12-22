/**
 * Contrato com o backend. Este arquivo é a fonte: o TypeScript sai daqui e
 * toda resposta passa por aqui antes de chegar na tela.
 * Nome de campo diferente no banco? Ajuste aqui, não nas telas.
 */
import { z } from 'zod';

/** Aceita id numérico ou texto. */
const id = z.union([z.string().min(1), z.number().transform(String)]);
/** Aceita number ou decimal em texto ("150.00"), comum em driver de banco. */
const numero = z.union([z.number(), z.string().regex(/^-?\d+(\.\d+)?$/).transform(Number)]);
/** Aceita boolean ou 'S'/'N'. O envio é sempre 'S'/'N' (ver `sn`). */
const flag = z.union([z.boolean(), z.enum(['S', 'N']).transform((v) => v === 'S')]);
const texto = z.string().nullish().transform((v) => v ?? '');
const data = z.string().regex(/^\d{4}-\d{2}-\d{2}/).transform((v) => v.slice(0, 10));
const hora = z.string().regex(/^\d{2}:\d{2}/).transform((v) => v.slice(0, 5));

export const sn = (v: boolean) => (v ? 'S' : 'N');

export const Vazio = z.unknown().transform(() => undefined);
export const Lista = <T extends z.ZodType>(item: T) => z.array(item);
export const Pagina = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    page: z.number().int(),
    pageSize: z.number().int().positive(),
    total: z.number().int(),
  });
export interface PaginaDe<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export const Login = z.object({ token: z.string().min(1), usuario: z.object({ nome: z.string() }) });

/* ---------- Cadastros ---------- */

export const Organizador = z.object({
  cnpj: texto,
  nome: texto,
  contato: texto,
  fone: texto,
  email: texto,
  end: texto,
  cep: texto,
  bairro: texto,
  cidade: texto,
  uf: texto,
  logo: texto,
});
export type Organizador = z.output<typeof Organizador>;

export const Evento = z.object({
  id,
  codigo: z.string(),
  nome: z.string(),
  maxCarga: numero,
  maxDevolucao: numero,
  tempoEstorno: numero,
  logo: texto,
});
export type Evento = z.output<typeof Evento>;

export const Dia = z.object({ id, diaInicial: data, horaInicial: hora, diaFinal: data, horaFinal: hora });
export type Dia = z.output<typeof Dia>;

export const Vendedor = z.object({ id, nome: z.string(), documento: texto, responsavel: texto, fone: texto, ativo: flag });
export type Vendedor = z.output<typeof Vendedor>;

export const GRUPOS = ['Bebida', 'Salgado', 'Doce', 'Ingresso/Convite', 'Combo/Kit'] as const;
export const Produto = z.object({ id, cod: z.string(), descr: z.string(), grupo: texto, ativo: flag });
export type Produto = z.output<typeof Produto>;

export const Usuario = z.object({ id, nome: z.string(), codCaixa: texto, tipo: texto, ativo: flag });
export type Usuario = z.output<typeof Usuario>;

export const Barraca = z.object({
  id,
  vendorId: id,
  nome: z.string(),
  documento: texto,
  responsavel: texto,
  products: z.array(z.object({ productId: id, cod: texto, descr: z.string(), preco: numero, repasse: numero, ativo: flag })),
  users: z.array(z.object({ userId: id, nome: z.string(), codCaixa: texto, admin: flag })),
});
export type Barraca = z.output<typeof Barraca>;
export type BarracaProduto = Barraca['products'][number];

/* ---------- Operação ---------- */

export const FORMAS = ['PIX', 'Débito', 'Crédito', 'Dinheiro'] as const;
export const Forma = z.enum(FORMAS);
export type Forma = z.output<typeof Forma>;

const valoresCaixa = {
  pix: numero,
  debito: numero,
  credito: numero,
  dinheiro: numero,
  cargas: numero,
  estornos: numero,
  devolucoes: numero,
  sangrias: numero,
  saldo: numero,
};
export const TotaisCaixa = z.object(valoresCaixa);
export type TotaisCaixa = z.output<typeof TotaisCaixa>;

export const StatusFechamento = z.enum(['ABERTO', 'FECHADO']);
export const Caixa = z.object({
  userId: id,
  codCaixa: z.string(),
  nome: z.string(),
  tipo: texto,
  ...valoresCaixa,
  fechamento: z
    .object({ informedAmount: numero, status: StatusFechamento, note: texto })
    .nullish()
    .transform((v) => v ?? null),
});
export type Caixa = z.output<typeof Caixa>;
export const Caixas = z.object({ totais: TotaisCaixa, caixas: z.array(Caixa) });

const vendaValores = { bruto: numero, repasse: numero, liquido: numero };
export const Vendas = z.object({
  totais: z.object(vendaValores),
  barracas: z.array(z.object({ boothId: id, nome: z.string(), ...vendaValores })),
  produtos: z.array(
    z.object({
      boothId: id,
      barraca: z.string(),
      productId: id,
      cod: texto,
      descr: z.string(),
      qty: numero,
      unitPrice: numero,
      ...vendaValores,
    }),
  ),
});
export type Vendas = z.output<typeof Vendas>;

export const Resumo = z.object({
  totais: z.object({
    cargas: numero,
    consumo: numero,
    devolucoes: numero,
    saldoCartoes: numero,
    repasse: numero,
    receita: numero,
  }),
  dias: z.array(z.object({ date: data, cargas: numero, vendas: numero })),
  turnos: z.array(z.object({ turno: z.string(), cargas: numero, vendas: numero })),
  /** Opcional. Alimenta o gráfico por hora da Visão geral. */
  horas: z
    .array(z.object({ date: data, hora, cargas: numero, vendas: numero }))
    .nullish()
    .transform((v) => v ?? []),
});
export type Resumo = z.output<typeof Resumo>;

export const Cartao = z.object({
  id,
  uid: z.string(),
  holder: texto,
  phone: texto,
  status: z.enum(['ATIVO', 'BLOQUEADO']),
  saldo: numero,
});
export type Cartao = z.output<typeof Cartao>;

export const TIPOS_MOVIMENTO = [
  'CARGA',
  'VENDA',
  'ZERAMENTO',
  'TRANSFERENCIA_ENTRADA',
  'TRANSFERENCIA_SAIDA',
  'BLOQUEIO',
  'DESBLOQUEIO',
] as const;
export const Movimento = z.object({
  id,
  cardId: id,
  cardUid: z.string(),
  holder: texto,
  date: data,
  time: hora,
  type: z.enum(TIPOS_MOVIMENTO),
  amount: numero,
  status: z.enum(['ATIVA', 'CANCELADA']),
  note: texto,
  paymentMethod: Forma.nullish().transform((v) => v ?? null),
  codCaixa: texto,
  barraca: texto,
  produto: texto,
  qty: numero.nullish().transform((v) => v ?? null),
});
export type Movimento = z.output<typeof Movimento>;

export const Sangria = z.object({
  id,
  caixaUserId: id,
  codCaixa: z.string(),
  date: data,
  time: hora,
  amount: numero,
  reason: texto,
});
export type Sangria = z.output<typeof Sangria>;

/* ---------- Visitante ---------- */

export const EventoVisitante = z.object({
  id,
  nome: z.string(),
  periodo: z.string(),
  local: texto,
  situacao: z.enum(['EM_ANDAMENTO', 'PRE_RECARGA', 'ENCERRADO']),
  saldo: numero,
});
export type EventoVisitante = z.output<typeof EventoVisitante>;

export const CartaoVisitante = z.object({
  evento: z.object({ id, nome: z.string(), situacao: EventoVisitante.shape.situacao }),
  uid: z.string(),
  titular: z.string(),
  status: z.enum(['ATIVO', 'BLOQUEADO']),
  saldo: numero,
  recargaMin: numero,
  recargaMax: numero,
});
export type CartaoVisitante = z.output<typeof CartaoVisitante>;

export const ItemCardapio = z.object({
  id,
  nome: z.string(),
  categoria: z.string(),
  preco: numero,
  barraca: z.string(),
  disponivel: flag,
});
export type ItemCardapio = z.output<typeof ItemCardapio>;

export const Lancamento = z.object({
  id,
  tipo: z.enum(['CREDITO', 'DEBITO']),
  titulo: z.string(),
  local: texto,
  date: data,
  time: hora,
  amount: numero,
});
export type Lancamento = z.output<typeof Lancamento>;
export const Extrato = Pagina(Lancamento).extend({ totalCreditos: numero, totalDebitos: numero });

export const Recarga = z.object({
  id,
  amount: numero,
  status: z.enum(['PENDENTE', 'PAGA', 'EXPIRADA', 'CANCELADA']),
  copiaECola: z.string(),
  /** Segundos até vencer, contados pelo servidor: relógio do celular pode estar errado. */
  expiraEmSegundos: z.number(),
});
export type Recarga = z.output<typeof Recarga>;

/** Conteúdo assinado pelo servidor. O front só desenha. */
export const TokenQr = z.object({ payload: z.string().min(1), codigo: z.string(), expiraEmSegundos: z.number().positive() });
export type TokenQr = z.output<typeof TokenQr>;
