import { z } from 'zod';
import { API_URL, TIMEOUT_MS } from './config';
import { getSessao, setSessao, type Perfil } from './session';

export type TipoErro = 'rede' | 'timeout' | 'http' | 'contrato';

export class ApiError extends Error {
  constructor(
    readonly tipo: TipoErro,
    message: string,
    readonly status = 0,
    /** Erros por campo, na chave usada no corpo enviado. */
    readonly campos: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
  /** Vale tentar de novo sem mudar nada? */
  get passageiro() {
    return this.tipo === 'rede' || this.tipo === 'timeout' || this.status >= 500 || this.status === 429;
  }
}

const ErroCorpo = z.object({
  mensagem: z.string().optional(),
  message: z.string().optional(),
  campos: z.record(z.string(), z.string()).optional(),
});

const PADRAO: Record<number, string> = {
  400: 'O servidor recusou os dados enviados. Revise os campos.',
  401: 'Sua sessão terminou. Entre de novo.',
  403: 'Seu usuário não tem permissão para isso.',
  404: 'Registro não encontrado. Ele pode ter sido removido.',
  409: 'O registro mudou enquanto você editava. Atualize e tente de novo.',
  422: 'O servidor recusou os dados enviados. Revise os campos.',
  429: 'Muitas tentativas seguidas. Espere um minuto.',
};

export type Query = Record<string, string | number | undefined>;

export interface Opcoes<S extends z.ZodType> {
  schema: S;
  perfil?: Perfil;
  query?: Query;
  body?: unknown;
  signal?: AbortSignal | undefined;
  /** Mesma chave = mesma operação. O backend não pode aplicar duas vezes. */
  idempotencia?: string;
}

export function montarUrl(base: string, path: string, query: Query = {}) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== '') q.set(k, String(v));
  const s = q.toString();
  return base + path + (s ? `?${s}` : '');
}

/** Escrito com import.meta.env direto para o pacote real não carregar a demonstração. */
const buscar: (url: string, init: RequestInit) => Promise<Response> =
  import.meta.env.VITE_DEMO === '1' ? async (u, i) => (await import('../demo/api')).fetchDemo(u, i) : (u, i) => fetch(u, i);

export async function request<S extends z.ZodType>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  { schema, perfil, query, body, signal, idempotencia }: Opcoes<S>,
): Promise<z.output<S>> {
  if (!API_URL) throw new ApiError('contrato', 'VITE_API_URL não está configurada.');

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (idempotencia) headers['Idempotency-Key'] = idempotencia;
  const sessao = perfil ? getSessao(perfil) : null;
  if (sessao) headers.Authorization = `Bearer ${sessao.token}`;

  const limite = AbortSignal.timeout(TIMEOUT_MS);
  let status: number;
  let ok: boolean;
  let texto: string;
  try {
    const res = await buscar(montarUrl(API_URL, path, query), {
      method,
      headers,
      signal: signal ? AbortSignal.any([signal, limite]) : limite,
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    status = res.status;
    ok = res.ok;
    // Dentro do try: a conexão também pode cair no meio do corpo.
    texto = await res.text();
  } catch (e) {
    if (signal?.aborted) throw e;
    if (limite.aborted) {
      throw new ApiError(
        'timeout',
        method === 'GET'
          ? 'O servidor demorou demais para responder.'
          : idempotencia
            ? 'O servidor não confirmou a tempo. Pode tentar de novo aqui: a operação não será feita em dobro.'
            : 'O servidor não confirmou a tempo. Confira se foi salvo antes de repetir.',
      );
    }
    throw new ApiError('rede', 'Sem conexão com o servidor. Verifique a internet.');
  }

  let json: unknown;
  try {
    json = texto ? JSON.parse(texto) : undefined;
  } catch {
    json = undefined;
  }

  if (!ok) {
    // Só derruba a sessão que fez o pedido: outra pode ter entrado no meio.
    if (status === 401 && perfil && getSessao(perfil) === sessao) setSessao(perfil, null);
    const c = ErroCorpo.safeParse(json);
    const msg = c.success ? (c.data.mensagem ?? c.data.message) : undefined;
    throw new ApiError(
      'http',
      msg ?? PADRAO[status] ?? `O servidor falhou (erro ${status}). Tente de novo em instantes.`,
      status,
      c.success ? c.data.campos : {},
    );
  }

  const r = schema.safeParse(json);
  if (!r.success) {
    const i = r.error.issues[0];
    const onde = i?.path.join('.') || 'corpo';
    console.error(`[contrato] ${method} ${path}`, r.error.issues);
    throw new ApiError('contrato', `Resposta fora do contrato em ${method} ${path}, campo "${onde}".`, status);
  }
  return r.data;
}
