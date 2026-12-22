import type { z } from 'zod';
import { POR_PAGINA } from '../lib/config';
import { request, type Opcoes, type Query } from '../lib/http';
import * as s from './schemas';

const perfil = 'operador' as const;
type S = z.ZodType;
type Extra<T extends S> = Partial<Omit<Opcoes<T>, 'schema' | 'perfil'>>;
const get = <T extends S>(path: string, schema: T, query?: Query, signal?: AbortSignal) =>
  request('GET', path, { schema, perfil, signal, ...(query && { query }) });
const enviar = <T extends S>(m: 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, schema: T, extra: Extra<T> = {}) =>
  request(m, path, { schema, perfil, ...extra });

const e = encodeURIComponent;
const ev = (id: string) => `/eventos/${e(id)}`;
const barraca = (eventId: string, id: string) => `${ev(eventId)}/barracas/${e(id)}`;

export const login = (cpf: string, senha: string) =>
  request('POST', '/auth/operadores/login', { schema: s.Login, body: { cpf, senha } });

/* Cadastros */
export const getOrganizador = (sig?: AbortSignal) => get('/cliente', s.Organizador, undefined, sig);
export const salvarOrganizador = (body: s.Organizador) => enviar('PUT', '/cliente', s.Organizador, { body });

export const getEventos = (sig?: AbortSignal) => get('/eventos', s.Lista(s.Evento), undefined, sig);
export const salvarEvento = (id: string | null, body: Omit<s.Evento, 'id'>) =>
  id ? enviar('PUT', ev(id), s.Evento, { body }) : enviar('POST', '/eventos', s.Evento, { body });

export const getDias = (eventId: string, sig?: AbortSignal) => get(`${ev(eventId)}/dias`, s.Lista(s.Dia), undefined, sig);
export const salvarDia = (eventId: string, id: string | null, body: Omit<s.Dia, 'id'>) =>
  id
    ? enviar('PUT', `${ev(eventId)}/dias/${e(id)}`, s.Dia, { body })
    : enviar('POST', `${ev(eventId)}/dias`, s.Dia, { body });
export const excluirDia = (eventId: string, id: string) => enviar('DELETE', `${ev(eventId)}/dias/${e(id)}`, s.Vazio);

export const getVendedores = (sig?: AbortSignal) => get('/vendedores', s.Lista(s.Vendedor), undefined, sig);
export const criarVendedor = (body: Record<string, unknown>) => enviar('POST', '/vendedores', s.Vendedor, { body });
export const getProdutos = (sig?: AbortSignal) => get('/produtos', s.Lista(s.Produto), undefined, sig);
export const criarProduto = (body: Record<string, unknown>) => enviar('POST', '/produtos', s.Produto, { body });
export const getUsuarios = (sig?: AbortSignal) => get('/usuarios', s.Lista(s.Usuario), undefined, sig);
export const criarUsuario = (body: Record<string, unknown>) => enviar('POST', '/usuarios', s.Usuario, { body });

export const getBarracas = (eventId: string, sig?: AbortSignal) =>
  get(`${ev(eventId)}/barracas`, s.Lista(s.Barraca), undefined, sig);
export const criarBarraca = (eventId: string, vendorId: string) =>
  enviar('POST', `${ev(eventId)}/barracas`, s.Barraca, { body: { vendorId } });
export const excluirBarraca = (eventId: string, id: string) => enviar('DELETE', barraca(eventId, id), s.Vazio);
export const salvarProdutoBarraca = (
  eventId: string,
  boothId: string,
  productId: string,
  v: { preco: number; repasse: number; ativo: boolean },
) =>
  enviar('PUT', `${barraca(eventId, boothId)}/produtos/${e(productId)}`, s.Vazio, {
    body: { preco: v.preco, repasse: v.repasse, ativo: s.sn(v.ativo) },
  });
export const excluirProdutoBarraca = (eventId: string, boothId: string, productId: string) =>
  enviar('DELETE', `${barraca(eventId, boothId)}/produtos/${e(productId)}`, s.Vazio);
export const salvarUsuarioBarraca = (eventId: string, boothId: string, userId: string, admin: boolean) =>
  enviar('PUT', `${barraca(eventId, boothId)}/usuarios/${e(userId)}`, s.Vazio, { body: { admin: s.sn(admin) } });
export const excluirUsuarioBarraca = (eventId: string, boothId: string, userId: string) =>
  enviar('DELETE', `${barraca(eventId, boothId)}/usuarios/${e(userId)}`, s.Vazio);

/* Operação. `data` vazia = evento inteiro. */
export const getCaixas = (eventId: string, data: string, sig?: AbortSignal) =>
  get(`${ev(eventId)}/caixas`, s.Caixas, { data }, sig);
export const getVendas = (eventId: string, data: string, sig?: AbortSignal) =>
  get(`${ev(eventId)}/vendas`, s.Vendas, { data }, sig);
export const getResumo = (eventId: string, data: string, sig?: AbortSignal) =>
  get(`${ev(eventId)}/resumo`, s.Resumo, { data }, sig);

export const getCartoes = (eventId: string, q: { busca: string; page: number }, sig?: AbortSignal) =>
  get(`${ev(eventId)}/cartoes`, s.Pagina(s.Cartao), { ...q, pageSize: POR_PAGINA }, sig);
export const getCartao = (eventId: string, id: string, sig?: AbortSignal) =>
  get(`${ev(eventId)}/cartoes/${e(id)}`, s.Cartao, undefined, sig);

export interface FiltroMovimentos {
  data?: string;
  cardId?: string;
  /** Um tipo ou vários separados por vírgula. */
  type?: string;
  status?: string;
  busca?: string;
  page: number;
  pageSize?: number;
}
export const getMovimentos = (eventId: string, f: FiltroMovimentos, sig?: AbortSignal) =>
  get(`${ev(eventId)}/movimentos`, s.Pagina(s.Movimento), { pageSize: POR_PAGINA, ...f }, sig);

/* Dinheiro. Toda escrita leva Idempotency-Key. */
const mov = (eventId: string, id: string) => `${ev(eventId)}/movimentos/${e(id)}`;
const cartao = (eventId: string, id: string) => `${ev(eventId)}/cartoes/${e(id)}`;
type Chave = string;

export const cancelarMovimento = (eventId: string, id: string, motivo: string, idempotencia: Chave) =>
  enviar('POST', `${mov(eventId, id)}/cancelamento`, s.Vazio, { body: { motivo }, idempotencia });
export const ajustarCarga = (
  eventId: string,
  id: string,
  body: { paymentMethod: s.Forma } | { amount: number },
  idempotencia: Chave,
) => enviar('PATCH', mov(eventId, id), s.Vazio, { body, idempotencia });
export const bloquearCartao = (eventId: string, id: string, bloquear: boolean, motivo: string, idempotencia: Chave) =>
  enviar('POST', `${cartao(eventId, id)}/${bloquear ? 'bloqueio' : 'desbloqueio'}`, s.Vazio, { body: { motivo }, idempotencia });
/** Devolve o cartão de destino. */
export const transferirSaldo = (eventId: string, id: string, body: { uidDestino: string; motivo: string }, idempotencia: Chave) =>
  enviar('POST', `${cartao(eventId, id)}/transferencia`, s.Cartao, { body, idempotencia });
export const zerarCartao = (eventId: string, id: string, body: { caixaUserId: string; saldoEsperado: number }, idempotencia: Chave) =>
  enviar('POST', `${cartao(eventId, id)}/zeramento`, s.Vazio, { body, idempotencia });

export const getSangrias = (eventId: string, data: string, sig?: AbortSignal) =>
  get(`${ev(eventId)}/sangrias`, s.Lista(s.Sangria), { data }, sig);
export type SangriaEnvio = Omit<s.Sangria, 'id' | 'codCaixa'>;
export const salvarSangria = (eventId: string, id: string | null, body: SangriaEnvio, idempotencia: Chave) =>
  id
    ? enviar('PUT', `${ev(eventId)}/sangrias/${e(id)}`, s.Vazio, { body, idempotencia })
    : enviar('POST', `${ev(eventId)}/sangrias`, s.Vazio, { body, idempotencia });
export const excluirSangria = (eventId: string, id: string) => enviar('DELETE', `${ev(eventId)}/sangrias/${e(id)}`, s.Vazio);

export const salvarFechamento = (
  eventId: string,
  caixaUserId: string,
  body: { informedAmount: number; status: 'ABERTO' | 'FECHADO'; note: string },
  idempotencia: Chave,
) => enviar('PUT', `${ev(eventId)}/fechamentos/${e(caixaUserId)}`, s.Vazio, { body, idempotencia });
