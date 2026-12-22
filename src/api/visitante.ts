import type { z } from 'zod';
import { request, type Query } from '../lib/http';
import * as s from './schemas';

const perfil = 'visitante' as const;
const ev = (id: string) => `/visitante/eventos/${encodeURIComponent(id)}`;
const get = <T extends z.ZodType>(path: string, schema: T, signal?: AbortSignal, query?: Query) =>
  request('GET', path, { schema, perfil, signal, ...(query && { query }) });

export const login = (cpf: string, senha: string) =>
  request('POST', '/auth/visitantes/login', { schema: s.Login, body: { cpf, senha } });
export const cadastrar = (body: { nome: string; cpf: string; fone: string; email: string; senha: string }) =>
  request('POST', '/auth/visitantes', { schema: s.Login, body });
export const pedirCodigo = (identificador: string) =>
  request('POST', '/auth/visitantes/senha/codigo', { schema: s.Vazio, body: { identificador } });
export const redefinirSenha = (body: { identificador: string; codigo: string; senha: string }) =>
  request('POST', '/auth/visitantes/senha', { schema: s.Vazio, body });

export const getEventos = (sig?: AbortSignal) => get('/visitante/eventos', s.Lista(s.EventoVisitante), sig);
export const getCartao = (id: string, sig?: AbortSignal) => get(`${ev(id)}/cartao`, s.CartaoVisitante, sig);
export const getCardapio = (id: string, sig?: AbortSignal) => get(`${ev(id)}/cardapio`, s.Lista(s.ItemCardapio), sig);
export const getExtrato = (id: string, q: { tipo: string; page: number; pageSize: number }, sig?: AbortSignal) =>
  get(`${ev(id)}/extrato`, s.Extrato, sig, q);

export const criarRecarga = (id: string, amount: number, idempotencia: string) =>
  request('POST', `${ev(id)}/recargas`, { schema: s.Recarga, perfil, body: { amount }, idempotencia });
export const getRecarga = (id: string, recargaId: string, sig?: AbortSignal) =>
  get(`${ev(id)}/recargas/${encodeURIComponent(recargaId)}`, s.Recarga, sig);
export const gerarQr = (id: string, sig?: AbortSignal) =>
  request('POST', `${ev(id)}/qrcode`, { schema: s.TokenQr, perfil, signal: sig });
