// API falsa para os testes e2e. Dados inventados. Nunca importar em src/.
import { createServer } from 'node:http';

const novo = () => {
  const barracas = [
    { id: 1, vendorId: 1, nome: 'Chopp do Morro', documento: '11.111.111/0001-11', responsavel: 'Resp. Um', products: [
      { productId: 1, cod: 'BEB01', descr: 'Chopp pilsen 500 ml', preco: '16.00', repasse: 82, ativo: 'S' },
      { productId: 2, cod: 'BEB02', descr: 'Água mineral 500 ml', preco: '6.00', repasse: 80, ativo: 'N' }],
      users: [{ userId: 3, nome: 'Operador Três', codCaixa: 'PDV01', admin: 'S' }] },
    { id: 2, vendorId: 2, nome: 'Espetinho da Praça', documento: '', responsavel: 'Resp. Dois', products: [
      { productId: 3, cod: 'SAL01', descr: 'Espetinho de carne', preco: '14.00', repasse: 85, ativo: 'S' },
      { productId: 4, cod: 'SAL02', descr: 'Hambúrguer artesanal com queijo', preco: '28.00', repasse: 85, ativo: 'S' }], users: [] },
  ];
  const usuarios = [
    { id: 1, nome: 'Operador Um', codCaixa: 'CX01', tipo: 'Caixa', ativo: 'S' },
    { id: 2, nome: 'Operador Dois', codCaixa: 'CX02', tipo: 'Caixa', ativo: 'S' },
    { id: 3, nome: 'Operador Três', codCaixa: 'PDV01', tipo: 'Supervisor', ativo: 'S' },
  ];
  const cartoes = Array.from({ length: 64 }, (_, i) => ({
    id: i + 1, uid: `04A1B2${(i + 16).toString(16).toUpperCase()}`, holder: `Visitante ${i + 1}`, phone: '(11) 90000-0000', status: i === 3 ? 'BLOQUEADO' : 'ATIVO',
  }));
  const movs = [];
  const formas = ['PIX', 'PIX', 'Crédito', 'Débito', 'Dinheiro'];
  let id = 0;
  for (let i = 0; i < 64; i++) {
    const c = cartoes[i];
    const date = i % 2 ? '2026-11-24' : '2026-11-23';
    const base = { cardId: c.id, cardUid: c.uid, holder: c.holder, date, status: 'ATIVA', note: null };
    movs.push({ ...base, id: ++id, time: `${15 + [0, 1, 1, 2, 2, 2, 3, 3, 4, 5][i % 10]}:${String(i % 60).padStart(2, '0')}`, type: 'CARGA', amount: 50 + (i % 5) * 50, paymentMethod: formas[i % 5], caixaUserId: 1 + (i % 2), codCaixa: `CX0${1 + (i % 2)}` });
    const b = barracas[i % 2]; const p = b.products[b.id === 1 ? 0 : i % 3 ? 0 : 1];
    movs.push({ ...base, id: ++id, time: `${17 + [0, 1, 2, 2, 3, 3, 3, 4, 4, 5][i % 10]}:${String(i % 60).padStart(2, '0')}`, type: 'VENDA', amount: Number(p.preco) * 2, qty: 2, boothId: b.id, barraca: b.nome, productId: p.productId, produto: p.descr });
  }
  return {
    cliente: { nome: 'Organização de Teste', cnpj: '00.000.000/0001-00', contato: 'Contato', fone: '(11) 90000-0000', email: 'teste@example.com', logo: null },
    eventos: [{ id: 1, codigo: 'TESTE26', nome: 'Festa de Teste 2026', maxCarga: '500.00', maxDevolucao: 200, tempoEstorno: 15, logo: null }],
    dias: [{ id: 1, diaInicial: '2026-11-23', horaInicial: '17:00:00', diaFinal: '2026-11-23', horaFinal: '23:59' }, { id: 2, diaInicial: '2026-11-24', horaInicial: '12:00', diaFinal: '2026-11-24', horaFinal: '23:00' }],
    barracas, usuarios, cartoes, movs,
    vendedores: [{ id: 1, nome: 'Chopp do Morro', ativo: 'S' }, { id: 2, nome: 'Espetinho da Praça', ativo: 'S' }, { id: 3, nome: 'Doces da Serra', ativo: 'S' }],
    produtos: [{ id: 1, cod: 'BEB01', descr: 'Chopp pilsen 500 ml', grupo: 'Bebida', ativo: 'S' }, { id: 5, cod: 'DOC01', descr: 'Crepe de morango', grupo: 'Doce', ativo: 'S' }],
    sangrias: [{ id: 1, caixaUserId: 1, codCaixa: 'CX01', date: '2026-11-23', time: '21:30', amount: 80, reason: 'Cofre central' }],
    fechamentos: {}, chaves: [], recargas: {}, extra: 0, falhar: null, qr: 0,
  };
};
let db = novo();
const soma = (l, f) => l.reduce((s, x) => s + f(x), 0);
const saldo = (c) => soma(db.movs.filter((m) => m.cardId === c.id && m.status === 'ATIVA'), (m) => ({ CARGA: 1, TRANSFERENCIA_ENTRADA: 1, VENDA: -1, ZERAMENTO: -1, TRANSFERENCIA_SAIDA: -1 })[m.type] * m.amount || 0);
const cart = (c) => ({ ...c, saldo: saldo(c) });
const pagina = (l, q) => { const page = +(q.get('page') ?? 1); const pageSize = Math.min(100, +(q.get('pageSize') ?? 50)); return { items: l.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: l.length }; };

function caixas(data) {
  const ms = db.movs.filter((m) => !data || m.date === data);
  const linhas = db.usuarios.map((u) => {
    const cg = ms.filter((m) => m.type === 'CARGA' && m.caixaUserId === u.id);
    const f = (p) => soma(cg.filter((m) => m.status === 'ATIVA' && m.paymentMethod === p), (m) => m.amount);
    const r = { userId: u.id, codCaixa: u.codCaixa, nome: u.nome, tipo: u.tipo, pix: f('PIX'), debito: f('Débito'), credito: f('Crédito'), dinheiro: f('Dinheiro') };
    r.cargas = r.pix + r.debito + r.credito + r.dinheiro;
    r.estornos = soma(cg.filter((m) => m.status === 'CANCELADA'), (m) => m.amount);
    r.devolucoes = soma(ms.filter((m) => m.type === 'ZERAMENTO' && m.caixaUserId === u.id), (m) => m.amount);
    r.sangrias = soma(db.sangrias.filter((s) => s.caixaUserId === u.id && (!data || s.date === data)), (s) => s.amount);
    r.saldo = r.cargas - r.devolucoes - r.sangrias;
    r.fechamento = db.fechamentos[u.id] ?? null;
    return r;
  });
  const totais = {};
  for (const k of ['pix', 'debito', 'credito', 'dinheiro', 'cargas', 'estornos', 'devolucoes', 'sangrias', 'saldo']) totais[k] = soma(linhas, (l) => l[k]);
  return { totais, caixas: linhas };
}
function vendas(data) {
  const ms = db.movs.filter((m) => m.type === 'VENDA' && m.status === 'ATIVA' && (!data || m.date === data));
  const produtos = db.barracas.flatMap((b) => b.products.map((p) => {
    const l = ms.filter((m) => m.boothId === b.id && m.productId === p.productId); const bruto = soma(l, (m) => m.amount); const repasse = Math.round(bruto * p.repasse) / 100;
    return { boothId: b.id, barraca: b.nome, productId: p.productId, cod: p.cod, descr: p.descr, qty: soma(l, (m) => m.qty), unitPrice: p.preco, bruto, repasse, liquido: bruto - repasse };
  })).filter((p) => p.qty);
  const t = (l) => ({ bruto: soma(l, (x) => x.bruto), repasse: soma(l, (x) => x.repasse), liquido: soma(l, (x) => x.liquido) });
  return { totais: t(produtos), barracas: db.barracas.map((b) => ({ boothId: b.id, nome: b.nome, ...t(produtos.filter((p) => p.boothId === b.id)) })), produtos };
}

const ok = {};
function rota(m, p, q, b, chave) {
  let r;
  const erro = (status, mensagem, campos) => { throw { status, corpo: { mensagem, campos } }; };
  if (p === '/saude') return ok;
  if (p === '/_reset') { db = novo(); return ok; }
  if (p === '/_falhar') { db.falhar = b; return ok; }
  if (p === '/_chaves') return db.chaves;
  if (p === '/_debitar') { db.extra -= b.valor; return ok; }
  if (p === '/_pagar') { for (const x of Object.values(db.recargas)) if (x.status === 'PENDENTE') { x.status = 'PAGA'; db.extra += x.amount; } return ok; }
  if (db.falhar && p.includes(db.falhar.rota) && m === (db.falhar.metodo ?? m)) {
    const f = db.falhar; if (--f.vezes <= 0) db.falhar = null;
    if (f.corpo) return f.corpo;
    erro(f.status, f.mensagem, f.campos);
  }
  if (chave) { if (db.chaves.includes(chave)) return ok; db.chaves.push(chave); }
  if (p.endsWith('/login')) return b.senha === 'certa' ? { token: 't', usuario: { nome: 'Pessoa de Teste' } } : erro(401, 'CPF ou senha não conferem.');
  if (p === '/cliente') { if (m === 'PUT') db.cliente = b; return db.cliente; }
  if (p === '/eventos') return db.eventos;
  if (p === '/vendedores') return db.vendedores;
  if (p === '/produtos') { if (m === 'POST') { const n = { ...b, id: 50 + db.produtos.length }; db.produtos.push(n); return n; } return db.produtos; }
  if (p === '/usuarios') { if (m === 'POST') { const n = { ...b, id: 50 + db.usuarios.length }; db.usuarios.push(n); return n; } return db.usuarios; }
  if (p === '/visitante/eventos') return [{ id: 1, nome: 'Festa de Teste 2026', periodo: '23 e 24 de novembro', local: 'Praça Central', situacao: 'EM_ANDAMENTO', saldo: 85.5 }, { id: 2, nome: 'Encontro de Carros', periodo: '20 de dezembro', local: 'Pavilhão', situacao: 'PRE_RECARGA', saldo: 0 }];
  if ((r = p.match(/^\/visitante\/eventos\/\d+\/(.+)$/))) {
    if (r[1] === 'cartao') return { evento: { id: 1, nome: 'Festa de Teste 2026', situacao: 'EM_ANDAMENTO' }, uid: 'EV-9482', titular: 'Pessoa de Teste', status: 'ATIVO', saldo: 85.5 + db.extra, recargaMin: 5, recargaMax: 500 };
    if (r[1] === 'cardapio') return [['Pastel de carne', 'Salgados', 10, 'Pastelaria'], ['Caldo de cana 500 ml', 'Bebidas', 8, 'Pastelaria'], ['Milho cozido na manteiga', 'Salgados', 7, 'Sabores da Roça'], ['Canjica com canela', 'Doces', 9, 'Doces da Serra'], ['Maçã do amor', 'Doces', 8.5, 'Doces da Serra']].map(([nome, categoria, preco, barraca], id) => ({ id, nome, categoria, preco, barraca, disponivel: id !== 4 }));
    if (r[1] === 'extrato') { const l = [['DEBITO', '2x Pastel de carne', 'Pastelaria', 26, '16:42'], ['DEBITO', '1x Espetinho e refrigerante', 'Espetinho da Praça', 18.5, '15:50'], ['CREDITO', 'Recarga PIX', '', 80, '15:10'], ['CREDITO', 'Recarga no caixa', 'Entrada principal', 50, '14:25']].map(([tipo, titulo, local, amount, time], id) => ({ id, tipo, titulo, local, amount, time, date: '2026-11-23' })).filter((x) => !q.get('tipo') || x.tipo === q.get('tipo')); return { ...pagina(l, q), totalCreditos: 130, totalDebitos: 44.5 }; }
    if (r[1] === 'recargas') { const id = 'r' + (Object.keys(db.recargas).length + 1); return (db.recargas[id] = { id, amount: b.amount, status: 'PENDENTE', copiaECola: 'CODIGO-DE-TESTE-NAO-PAGAVEL-' + '0123456789'.repeat(9), expiraEmSegundos: 899 }); }
    if (r[1].startsWith('recargas/')) return db.recargas[r[1].slice(9)] ?? erro(404);
    if (r[1] === 'qrcode') return { payload: 'TESTE-' + ++db.qr, codigo: 'EV-9482-' + (7000 + db.qr), expiraEmSegundos: 30 };
  }
  if (!(r = p.match(/^\/eventos\/1\/([a-z]+)(?:\/([^/]+))?(?:\/([^/]+))?(?:\/([^/]+))?$/))) erro(404);
  const [, rec, id, sub, subId] = r; const data = q.get('data');
  if (rec === 'dias') return db.dias;
  if (rec === 'caixas') return caixas(data);
  if (rec === 'vendas') return vendas(data);
  if (rec === 'resumo') {
    const a = db.movs.filter((x) => x.status === 'ATIVA' && (!data || x.date === data)); const s = (t, l = a) => soma(l.filter((x) => x.type === t), (x) => x.amount); const v = vendas(data).totais;
    return { totais: { cargas: s('CARGA'), consumo: s('VENDA'), devolucoes: s('ZERAMENTO'), saldoCartoes: s('CARGA') - s('VENDA') - s('ZERAMENTO'), repasse: v.repasse, receita: v.liquido },
      dias: [...new Set(a.map((x) => x.date))].sort().map((date) => ({ date, cargas: s('CARGA', a.filter((x) => x.date === date)), vendas: s('VENDA', a.filter((x) => x.date === date)) })),
      horas: ['2026-11-23', '2026-11-24'].filter((d) => !data || d === data).flatMap((date) => [15, 16, 17, 18, 19, 20, 21, 22].map((h) => { const l = a.filter((x) => x.date === date && x.time.startsWith(String(h))); return { date, hora: `${h}:00`, cargas: s('CARGA', l), vendas: s('VENDA', l) }; })) };
  }
  if (rec === 'sangrias') {
    if (m === 'GET') return db.sangrias.filter((x) => !data || x.date === data);
    if (m === 'DELETE') { db.sangrias = db.sangrias.filter((x) => String(x.id) !== id); return ok; }
    const x = { ...b, caixaUserId: +b.caixaUserId, codCaixa: db.usuarios.find((u) => u.id === +b.caixaUserId).codCaixa };
    if (id) Object.assign(db.sangrias.find((s) => String(s.id) === id), x); else db.sangrias.push({ id: Date.now(), ...x });
    return ok;
  }
  if (rec === 'fechamentos') { db.fechamentos[id] = b; return ok; }
  if (rec === 'barracas') {
    if (m === 'GET') return db.barracas;
    if (m === 'POST') { const v = db.vendedores.find((x) => x.id === +b.vendorId); const n = { id: 9, vendorId: v.id, nome: v.nome, products: [], users: [] }; db.barracas.push(n); return n; }
    const ba = db.barracas.find((x) => String(x.id) === id);
    if (sub === 'produtos' && m === 'PUT') { const e = ba.products.find((x) => String(x.productId) === subId); if (e) Object.assign(e, b); else { const pr = db.produtos.find((x) => String(x.id) === subId); ba.products.push({ productId: pr.id, cod: pr.cod, descr: pr.descr, ...b }); } }
    if (sub === 'usuarios' && m === 'PUT') { const u = db.usuarios.find((x) => String(x.id) === subId); ba.users.push({ userId: u.id, nome: u.nome, codCaixa: u.codCaixa, ...b }); }
    return ok;
  }
  if (rec === 'cartoes') {
    if (!id) { const t = (q.get('busca') ?? '').toLowerCase(); return pagina(db.cartoes.filter((c) => (c.uid + c.holder).toLowerCase().includes(t)).map(cart), q); }
    const c = db.cartoes.find((x) => String(x.id) === id); if (!c) erro(404);
    if (sub === 'bloqueio') c.status = 'BLOQUEADO'; else if (sub === 'desbloqueio') c.status = 'ATIVO';
    else if (sub === 'zeramento') db.movs.push({ id: Date.now(), cardId: c.id, cardUid: c.uid, date: '2026-11-24', time: '22:00', type: 'ZERAMENTO', amount: saldo(c), status: 'ATIVA', caixaUserId: +b.caixaUserId, codCaixa: 'CX01' });
    return cart(c);
  }
  if (rec === 'movimentos') {
    const mv = db.movs.find((x) => String(x.id) === id);
    if (sub === 'cancelamento') { mv.status = 'CANCELADA'; mv.note = b.motivo; return ok; }
    if (m === 'PATCH') { Object.assign(mv, b); return ok; }
    const t = q.get('type')?.split(','); const bus = (q.get('busca') ?? '').toLowerCase();
    return pagina(db.movs.filter((x) => (!data || x.date === data) && (!t || t.includes(x.type)) && (!q.get('status') || x.status === q.get('status')) && (!q.get('cardId') || String(x.cardId) === q.get('cardId')) && [x.cardUid, x.holder, x.barraca, x.codCaixa].join(' ').toLowerCase().includes(bus)).sort((a, z) => (z.date + z.time).localeCompare(a.date + a.time)), q);
  }
  return erro(404);
}

createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*, Authorization');
  res.setHeader('Access-Control-Allow-Methods', '*');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  let txt = ''; for await (const c of req) txt += c;
  const u = new URL(req.url, 'http://x');
  try {
    const r = rota(req.method, u.pathname, u.searchParams, txt ? JSON.parse(txt) : {}, req.headers['idempotency-key']);
    if (r === ok) return res.writeHead(204).end();
    res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(r));
  } catch (e) {
    if (!e.status) console.error(e);
    res.writeHead(e.status ?? 500, { 'Content-Type': 'application/json' }).end(JSON.stringify(e.corpo ?? {}));
  }
}).listen(4174);
