/**
 * Backend de mentira, dentro do navegador. Só entra no pacote enquanto VITE_API_URL não existe.
 * Segue docs/API.md. Para remover: README, seção "Sem o backend".
 */
import { agora } from '../lib/format';
import { MEU_CARTAO, semear, type Banco, type Cartao, type Mov } from './dados';

const CHAVE = 'gatevendas.ficticio.v2';
const PIX_SEGUNDOS = 8;
let memoria: Banco | null = null;

/** localStorage: gestão e cartão em abas diferentes veem os mesmos dados. */
function abrir(): Banco {
  try {
    const t = localStorage.getItem(CHAVE);
    const db = t ? (JSON.parse(t) as Banco) : null;
    // As datas são em torno de hoje: virou o dia, nasce de novo.
    if (db?.semeadoEm === agora().data) return db;
  } catch {
    /* bloqueado: fica em memória */
  }
  if (memoria?.semeadoEm !== agora().data) memoria = semear();
  return memoria;
}
function gravar(db: Banco) {
  memoria = db;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(db));
  } catch {
    /* cheio ou bloqueado */
  }
}
export function recomecar() {
  memoria = null;
  try {
    localStorage.removeItem(CHAVE);
  } catch {
    /* nada a apagar */
  }
}

class Recusa extends Error {
  constructor(readonly status: number, mensagem: string, readonly campos?: Record<string, string>) {
    super(mensagem);
  }
}
type Corpo = Record<string, unknown>;
const txt = (b: Corpo, k: string) => String(b[k] ?? '');
const num = (b: Corpo, k: string) => Number(b[k] ?? 0);
const sim = (b: Corpo, k: string) => b[k] === 'S' || b[k] === true;
/** Soma em centavos, para 0,1 + 0,2 não virar 0,30000000000000004. */
const soma = <T,>(l: T[], f: (x: T) => number) => l.reduce((s, x) => s + Math.round(f(x) * 100), 0) / 100;
const achar = <T,>(v: T | undefined): T => {
  if (!v) throw new Recusa(404, 'Registro não encontrado.');
  return v;
};
const SINAL: Partial<Record<Mov['type'], number>> = { CARGA: 1, TRANSFERENCIA_ENTRADA: 1, VENDA: -1, ZERAMENTO: -1, TRANSFERENCIA_SAIDA: -1 };

function responder(db: Banco, metodo: string, url: URL, b: Corpo): unknown {
  const q = url.searchParams;
  const partes = url.pathname.split('/').filter(Boolean).slice(1).map(decodeURIComponent);
  const id = (p: string) => p + ++db.seq;
  const ver = metodo === 'GET';
  const data = q.get('data') ?? '';
  const pagina = <T,>(l: T[]) => {
    const page = Number(q.get('page') ?? 1);
    const pageSize = Number(q.get('pageSize') ?? 50);
    return { items: l.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: l.length };
  };
  const saldo = (cardId: string) =>
    soma(db.movimentos.filter((m) => m.cardId === cardId && m.status === 'ATIVA'), (m) => (SINAL[m.type] ?? 0) * m.amount);
  const comSaldo = (c: Cartao) => ({ ...c, saldo: saldo(c.id) });
  const lancar = (c: Cartao, m: Partial<Mov> & Pick<Mov, 'type' | 'amount'>) => {
    const { data: date, hora: time } = agora();
    db.movimentos.push({
      id: id('m'), eventId: c.eventId, cardId: c.id, cardUid: c.uid, holder: c.holder, date, time, status: 'ATIVA', note: '',
      paymentMethod: null, codCaixa: '', caixaUserId: '', barraca: '', boothId: '', produto: '', productId: '', qty: null, ...m,
    });
  };
  const recentes = (l: Mov[]) => l.toSorted((a, z) => (z.date + z.time).localeCompare(a.date + a.time) || z.id.localeCompare(a.id));

  const [raiz = '', a = '', rec = '', rid = '', sub = '', subId = ''] = partes;

  if (raiz === 'cliente') {
    if (!ver) db.cliente = { ...db.cliente, ...(b as Partial<Banco['cliente']>) };
    return db.cliente;
  }
  if (raiz === 'vendedores') {
    if (ver) return db.vendedores;
    const v = { id: id('v'), nome: txt(b, 'nome'), documento: txt(b, 'documento'), responsavel: txt(b, 'responsavel'), fone: txt(b, 'fone'), ativo: true };
    db.vendedores.push(v);
    return v;
  }
  if (raiz === 'produtos') {
    if (ver) return db.produtos;
    if (db.produtos.some((p) => p.cod === txt(b, 'cod'))) throw new Recusa(422, 'Código já usado.', { cod: 'Já existe produto com este código.' });
    const p = { id: id('p'), cod: txt(b, 'cod'), descr: txt(b, 'descr'), grupo: txt(b, 'grupo'), ativo: true };
    db.produtos.push(p);
    return p;
  }
  if (raiz === 'usuarios') {
    if (ver) return db.usuarios;
    const u = { id: id('u'), nome: txt(b, 'nome'), codCaixa: txt(b, 'codCaixa'), tipo: txt(b, 'tipo'), ativo: true };
    db.usuarios.push(u);
    return u;
  }

  /* ---------- Visitante ---------- */
  if (raiz === 'visitante') {
    const meu = achar(db.cartoes.find((c) => c.id === MEU_CARTAO));
    if (!rec) {
      return db.eventos.map((e) => {
        const dias = db.dias.filter((d) => d.eventId === e.id).map((d) => d.diaInicial.split('-').reverse().slice(0, 2).join('/'));
        return { id: e.id, nome: e.nome, periodo: dias.join(', ').replace(/, ([^,]*)$/, ' e $1'), local: 'Praça Central', situacao: e.id === 'e1' ? 'EM_ANDAMENTO' : 'PRE_RECARGA', saldo: e.id === meu.eventId ? saldo(meu.id) : 0 };
      });
    }
    const evento = achar(db.eventos.find((e) => e.id === rec));
    // Primeiro acesso a outro evento: cria o cartão dele, com saldo próprio.
    let c = evento.id === meu.eventId ? meu : db.cartoes.find((x) => x.id === `${MEU_CARTAO}-${evento.id}`);
    if (!c) {
      c = { ...meu, id: `${MEU_CARTAO}-${evento.id}`, eventId: evento.id, uid: `04D${db.seq}`, status: 'ATIVO' };
      db.cartoes.push(c);
    }
    const cartao = c;
    if (rid === 'cartao') {
      return { evento: { id: evento.id, nome: evento.nome, situacao: evento.id === 'e1' ? 'EM_ANDAMENTO' : 'PRE_RECARGA' }, uid: cartao.uid, titular: cartao.holder, status: cartao.status, saldo: saldo(cartao.id), recargaMin: 5, recargaMax: evento.maxCarga };
    }
    if (rid === 'cardapio') {
      return db.barracas.filter((x) => x.eventId === evento.id).flatMap((x) =>
        x.products.map((p) => {
          const pr = achar(db.produtos.find((y) => y.id === p.productId));
          return { id: `${x.id}-${p.productId}`, nome: pr.descr, categoria: pr.grupo, preco: p.preco, barraca: db.vendedores.find((v) => v.id === x.vendorId)?.nome ?? '', disponivel: p.ativo };
        }),
      );
    }
    if (rid === 'extrato') {
      const l = recentes(db.movimentos.filter((m) => m.cardId === cartao.id && m.status === 'ATIVA' && SINAL[m.type])).map((m) => ({
        id: m.id,
        tipo: (SINAL[m.type] ?? 0) > 0 ? 'CREDITO' : 'DEBITO',
        titulo: m.type === 'VENDA' ? `${m.qty}x ${m.produto}` : m.type === 'CARGA' ? 'Recarga' : m.type === 'ZERAMENTO' ? 'Saldo devolvido' : 'Transferência',
        local: m.barraca || (m.codCaixa ? `Caixa ${m.codCaixa}` : m.note),
        date: m.date, time: m.time, amount: m.amount,
      }));
      const tipo = q.get('tipo');
      return { ...pagina(l.filter((x) => !tipo || x.tipo === tipo)), totalCreditos: soma(l.filter((x) => x.tipo === 'CREDITO'), (x) => x.amount), totalDebitos: soma(l.filter((x) => x.tipo === 'DEBITO'), (x) => x.amount) };
    }
    if (rid === 'qrcode') {
      const n = String(1000 + (++db.seq % 9000));
      return { payload: `DEMONSTRACAO-SEM-VALOR-${cartao.uid}-${n}`, codigo: `${cartao.uid}-${n}`, expiraEmSegundos: 30 };
    }
    if (rid === 'recargas') {
      let r = db.recargas.find((x) => x.id === sub);
      if (!ver) {
        r = { id: id('r'), cardId: cartao.id, amount: num(b, 'amount'), status: 'PENDENTE', criada: Date.now() };
        db.recargas.push(r);
      }
      const x = achar(r);
      // Sem banco aqui: o PIX "cai" sozinho depois de uns segundos.
      if (x.status === 'PENDENTE' && Date.now() - x.criada > PIX_SEGUNDOS * 1000) {
        x.status = 'PAGA';
        lancar(cartao, { type: 'CARGA', amount: x.amount, paymentMethod: 'PIX', note: 'Recarga pelo celular' });
      }
      return { id: x.id, amount: x.amount, status: x.status, copiaECola: 'DEMONSTRACAO-ESTE-CODIGO-NAO-COBRA-NADA', expiraEmSegundos: Math.max(0, 900 - (Date.now() - x.criada) / 1000) };
    }
  }

  /* ---------- Gestão ---------- */
  if (raiz !== 'eventos') throw new Recusa(404, 'Rota não existe nos dados fictícios.');
  if (!a) {
    if (ver) return db.eventos;
    const e = { ...(b as Omit<Banco['eventos'][number], 'id'>), id: id('e') };
    db.eventos.push(e);
    return e;
  }
  const evento = achar(db.eventos.find((e) => e.id === a));
  if (!rec) return Object.assign(evento, b);
  const doEvento = <T extends { eventId: string }>(l: T[]) => l.filter((x) => x.eventId === a);
  const naData = <T extends { date: string }>(l: T[]) => l.filter((x) => !data || x.date === data);
  const codigo = (uid: string) => db.usuarios.find((u) => u.id === uid)?.codCaixa ?? '';

  const vendas = () => {
    const ms = naData(doEvento(db.movimentos)).filter((m) => m.type === 'VENDA' && m.status === 'ATIVA');
    const bs = doEvento(db.barracas).map((x) => ({ ...x, nome: db.vendedores.find((v) => v.id === x.vendorId)?.nome ?? '' }));
    const produtos = bs.flatMap((x) =>
      x.products.flatMap((p) => {
        const l = ms.filter((m) => m.boothId === x.id && m.productId === p.productId);
        const pr = db.produtos.find((y) => y.id === p.productId);
        if (!l.length || !pr) return [];
        const bruto = soma(l, (m) => m.amount);
        const repasse = Math.round(bruto * p.repasse) / 100;
        return [{ boothId: x.id, barraca: x.nome, productId: p.productId, cod: pr.cod, descr: pr.descr, qty: l.reduce((s, m) => s + (m.qty ?? 1), 0), unitPrice: p.preco, bruto, repasse, liquido: soma([bruto, -repasse], (v) => v) }];
      }),
    );
    const t = (l: typeof produtos) => ({ bruto: soma(l, (v) => v.bruto), repasse: soma(l, (v) => v.repasse), liquido: soma(l, (v) => v.liquido) });
    return { totais: t(produtos), barracas: bs.map((x) => ({ boothId: x.id, nome: x.nome, ...t(produtos.filter((p) => p.boothId === x.id)) })), produtos };
  };

  switch (rec) {
    case 'dias': {
      if (ver) return doEvento(db.dias).toSorted((x, y) => x.diaInicial.localeCompare(y.diaInicial));
      if (metodo === 'DELETE') {
        db.dias = db.dias.filter((d) => d.id !== rid);
        return;
      }
      const v = b as Omit<Banco['dias'][number], 'id' | 'eventId'>;
      if (rid) return Object.assign(achar(db.dias.find((d) => d.id === rid)), v);
      const d = { ...v, id: id('d'), eventId: a };
      db.dias.push(d);
      return d;
    }
    case 'vendas':
      return vendas();
    case 'caixas': {
      const ms = naData(doEvento(db.movimentos));
      const campos = ['pix', 'debito', 'credito', 'dinheiro', 'cargas', 'estornos', 'devolucoes', 'sangrias', 'saldo'] as const;
      const linha = (uid: string, codCaixa: string, nome: string, tipo: string) => {
        const meus = ms.filter((m) => m.caixaUserId === uid);
        const cargas = meus.filter((m) => m.type === 'CARGA');
        const ativas = cargas.filter((m) => m.status === 'ATIVA');
        const f = (p: string) => soma(ativas.filter((m) => m.paymentMethod === p), (m) => m.amount);
        const total = soma(ativas, (m) => m.amount);
        const devolucoes = soma(meus.filter((m) => m.type === 'ZERAMENTO' && m.status === 'ATIVA'), (m) => m.amount);
        const sangrias = soma(naData(doEvento(db.sangrias)).filter((s) => s.caixaUserId === uid), (s) => s.amount);
        return {
          userId: uid || 'online', codCaixa, nome, tipo, pix: f('PIX'), debito: f('Débito'), credito: f('Crédito'), dinheiro: f('Dinheiro'),
          cargas: total, estornos: soma(cargas.filter((m) => m.status === 'CANCELADA'), (m) => m.amount), devolucoes, sangrias,
          saldo: soma([total, -devolucoes, -sangrias], (v) => v),
          fechamento: doEvento(db.fechamentos).find((x) => x.caixaUserId === (uid || 'online')) ?? null,
        };
      };
      const caixas = [...db.usuarios.filter((u) => u.codCaixa).map((u) => linha(u.id, u.codCaixa, u.nome, u.tipo)), linha('', 'APP', 'Recargas pelo celular', 'Automático')].filter(
        (c) => c.cargas || c.estornos || c.devolucoes || c.sangrias,
      );
      return { totais: Object.fromEntries(campos.map((k) => [k, soma(caixas, (c) => c[k])])), caixas };
    }
    case 'resumo': {
      const ms = naData(doEvento(db.movimentos)).filter((m) => m.status === 'ATIVA');
      const s = (t: string, l = ms) => soma(l.filter((m) => m.type === t), (m) => m.amount);
      const v = vendas().totais;
      const diurno = (m: Mov) => m.time >= '06:00' && m.time < '18:00';
      const turno = (nome: string, l: Mov[]) => ({ turno: nome, cargas: s('CARGA', l), vendas: s('VENDA', l) });
      return {
        totais: { cargas: s('CARGA'), consumo: s('VENDA'), devolucoes: s('ZERAMENTO'), saldoCartoes: soma([s('CARGA'), -s('VENDA'), -s('ZERAMENTO')], (x) => x), repasse: v.repasse, receita: v.liquido },
        dias: [...new Set(ms.map((m) => m.date))].sort().map((date) => { const l = ms.filter((m) => m.date === date); return { date, cargas: s('CARGA', l), vendas: s('VENDA', l) }; }),
        horas: [...new Set(ms.map((m) => m.date))].sort().flatMap((date) => {
          const l = ms.filter((m) => m.date === date);
          const hs = l.map((m) => Number(m.time.slice(0, 2)));
          const de = Math.min(...hs);
          return Array.from({ length: Math.max(...hs) - de + 1 }, (_, i) => {
            const h = String(de + i).padStart(2, '0');
            const x = l.filter((m) => m.time.startsWith(h));
            return { date, hora: `${h}:00`, cargas: s('CARGA', x), vendas: s('VENDA', x) };
          });
        }),
        turnos: [turno('Dia, 6h às 18h', ms.filter(diurno)), turno('Noite, 18h às 6h', ms.filter((m) => !diurno(m)))],
      };
    }
    case 'sangrias': {
      if (ver) return naData(doEvento(db.sangrias)).toSorted((x, y) => (y.date + y.time).localeCompare(x.date + x.time)).map((s) => ({ ...s, codCaixa: codigo(s.caixaUserId) }));
      if (metodo === 'DELETE') {
        db.sangrias = db.sangrias.filter((s) => s.id !== rid);
        return;
      }
      const v = { caixaUserId: txt(b, 'caixaUserId'), date: txt(b, 'date'), time: txt(b, 'time'), amount: num(b, 'amount'), reason: txt(b, 'reason') };
      if (rid) Object.assign(achar(db.sangrias.find((s) => s.id === rid)), v);
      else db.sangrias.push({ ...v, id: id('s'), eventId: a });
      return;
    }
    case 'fechamentos':
      db.fechamentos = db.fechamentos.filter((f) => !(f.eventId === a && f.caixaUserId === rid));
      db.fechamentos.push({ eventId: a, caixaUserId: rid, informedAmount: num(b, 'informedAmount'), status: txt(b, 'status') === 'ABERTO' ? 'ABERTO' : 'FECHADO', note: txt(b, 'note') });
      return;
    case 'barracas': {
      const completa = (x: Banco['barracas'][number]) => {
        const v = achar(db.vendedores.find((y) => y.id === x.vendorId));
        return {
          id: x.id, vendorId: v.id, nome: v.nome, documento: v.documento, responsavel: v.responsavel,
          products: x.products.map((p) => { const y = achar(db.produtos.find((z) => z.id === p.productId)); return { ...p, cod: y.cod, descr: y.descr }; }),
          users: x.users.map((u) => { const y = achar(db.usuarios.find((z) => z.id === u.userId)); return { ...u, nome: y.nome, codCaixa: y.codCaixa }; }),
        };
      };
      if (ver) return doEvento(db.barracas).map(completa);
      if (metodo === 'POST') {
        const n = { id: id('b'), eventId: a, vendorId: txt(b, 'vendorId'), products: [], users: [] };
        db.barracas.push(n);
        return completa(n);
      }
      const x = achar(db.barracas.find((y) => y.id === rid));
      if (!sub) {
        if (db.movimentos.some((m) => m.boothId === rid)) throw new Recusa(409, 'Barraca já vendeu. Tire os produtos de venda em vez de remover.');
        db.barracas = db.barracas.filter((y) => y !== x);
      } else if (sub === 'produtos') {
        if (metodo === 'DELETE') {
          if (db.movimentos.some((m) => m.boothId === rid && m.productId === subId)) throw new Recusa(409, 'Produto já vendeu. Use Alterar e desmarque "À venda".');
          x.products = x.products.filter((p) => p.productId !== subId);
        } else {
          const novo = { productId: subId, preco: num(b, 'preco'), repasse: num(b, 'repasse'), ativo: sim(b, 'ativo') };
          const p = x.products.find((y) => y.productId === subId);
          if (p) Object.assign(p, novo);
          else x.products.push(novo);
        }
      } else {
        x.users = x.users.filter((u) => u.userId !== subId);
        if (metodo === 'PUT') x.users.push({ userId: subId, admin: sim(b, 'admin') });
      }
      return;
    }
    case 'cartoes': {
      const cs = doEvento(db.cartoes);
      if (!rid) {
        const t = (q.get('busca') ?? '').toLowerCase();
        const r = pagina(cs.filter((c) => `${c.uid} ${c.holder}`.toLowerCase().includes(t)));
        return { ...r, items: r.items.map(comSaldo) };
      }
      const c = achar(cs.find((x) => x.id === rid));
      if (ver) return comSaldo(c);
      const motivo = txt(b, 'motivo');
      const s = saldo(c.id);
      if (sub === 'bloqueio' || sub === 'desbloqueio') {
        c.status = sub === 'bloqueio' ? 'BLOQUEADO' : 'ATIVO';
        lancar(c, { type: sub === 'bloqueio' ? 'BLOQUEIO' : 'DESBLOQUEIO', amount: 0, note: motivo });
        return;
      }
      if (sub === 'zeramento') {
        if (s !== num(b, 'saldoEsperado')) throw new Recusa(409, 'O saldo mudou. Volte e confira.');
        if (s > evento.maxDevolucao) throw new Recusa(422, 'Acima do limite de devolução do evento.');
        const uid = txt(b, 'caixaUserId');
        lancar(c, { type: 'ZERAMENTO', amount: s, caixaUserId: uid, codCaixa: codigo(uid) });
        return;
      }
      const uid = txt(b, 'uidDestino');
      let destino = cs.find((x) => x.uid === uid);
      if (destino?.status === 'BLOQUEADO') throw new Recusa(422, 'Cartão de destino bloqueado.', { uidDestino: 'Este cartão está bloqueado.' });
      if (!destino) {
        destino = { ...c, id: id('c'), uid, status: 'ATIVO' };
        db.cartoes.push(destino);
      }
      lancar(c, { type: 'TRANSFERENCIA_SAIDA', amount: s, note: `Para ${uid}. ${motivo}` });
      lancar(destino, { type: 'TRANSFERENCIA_ENTRADA', amount: s, note: `De ${c.uid}. ${motivo}` });
      c.status = 'BLOQUEADO';
      return comSaldo(destino);
    }
    case 'movimentos': {
      if (ver) {
        const tipos = q.get('type')?.split(',');
        const t = (q.get('busca') ?? '').toLowerCase();
        const [status, cardId] = [q.get('status'), q.get('cardId')];
        return pagina(recentes(naData(doEvento(db.movimentos)).filter((m) =>
          (!tipos || tipos.includes(m.type)) && (!status || m.status === status) && (!cardId || m.cardId === cardId) &&
          `${m.cardUid} ${m.holder} ${m.barraca} ${m.codCaixa}`.toLowerCase().includes(t))));
      }
      const m = achar(db.movimentos.find((x) => x.id === rid));
      if (m.status === 'CANCELADA') throw new Recusa(409, 'Este lançamento já foi cancelado.');
      const novo = sub === 'cancelamento' ? 0 : 'amount' in b ? num(b, 'amount') : m.amount;
      if (m.type === 'CARGA' && saldo(m.cardId) - m.amount + novo < 0) throw new Recusa(422, 'O visitante já gastou parte desta carga. O saldo ficaria negativo.');
      if (sub === 'cancelamento') Object.assign(m, { status: 'CANCELADA', note: txt(b, 'motivo') });
      else Object.assign(m, b);
      return;
    }
  }
  throw new Recusa(404, 'Rota não existe nos dados fictícios.');
}

/** Mesma assinatura do fetch. O resto do front não sabe a diferença. */
export async function fetchDemo(url: string, init: RequestInit): Promise<Response> {
  await new Promise((ok) => setTimeout(ok, 120));
  init.signal?.throwIfAborted();
  // Abrir, mudar e gravar sem await no meio: duas chamadas não se atropelam.
  const db = abrir();
  try {
    const r = responder(db, init.method ?? 'GET', new URL(url, 'http://ficticio'), init.body ? (JSON.parse(String(init.body)) as Corpo) : {});
    gravar(db);
    return r === undefined ? new Response(null, { status: 204 }) : Response.json(r);
  } catch (e) {
    if (e instanceof Recusa) return Response.json({ mensagem: e.message, campos: e.campos }, { status: e.status });
    throw e;
  }
}
