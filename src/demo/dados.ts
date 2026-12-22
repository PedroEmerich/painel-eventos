/** Dados fictícios da demonstração. Pessoas, barracas e valores inventados. */
import type { Forma, Movimento } from '../api/schemas';
import { agora } from '../lib/format';

export interface Mov extends Movimento {
  caixaUserId: string;
  boothId: string;
  productId: string;
  eventId: string;
}
interface Produto { id: string; cod: string; descr: string; grupo: string; ativo: boolean }
interface Usuario { id: string; nome: string; codCaixa: string; tipo: string; ativo: boolean }
interface Vendedor { id: string; nome: string; documento: string; responsavel: string; fone: string; ativo: boolean }
export interface Barraca {
  id: string;
  eventId: string;
  vendorId: string;
  products: { productId: string; preco: number; repasse: number; ativo: boolean }[];
  users: { userId: string; admin: boolean }[];
}
export interface Cartao { id: string; eventId: string; uid: string; holder: string; phone: string; status: 'ATIVO' | 'BLOQUEADO' }
export interface Recarga { id: string; cardId: string; amount: number; status: 'PENDENTE' | 'PAGA'; criada: number }

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dia = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return iso(d);
};

/** Sorteio com semente: a demonstração nasce igual para todo mundo. */
function sorteio(semente: number) {
  let s = semente;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Cartão que a área do visitante usa. */
export const MEU_CARTAO = 'c1';

export function semear() {
  const r = sorteio(26);
  const um = <T,>(l: readonly T[]) => l[Math.floor(r() * l.length)] as T;
  const [anteontem, ontem, hoje] = [dia(-2), dia(-1), dia(0)];
  const produtos: Produto[] = [
    ['BEB01', 'Chopp pilsen 500 ml', 'Bebida'],
    ['BEB02', 'Refrigerante lata', 'Bebida'],
    ['BEB03', 'Água mineral 500 ml', 'Bebida'],
    ['BEB04', 'Caldo de cana 500 ml', 'Bebida'],
    ['SAL01', 'Espetinho de carne', 'Salgado'],
    ['SAL02', 'Hambúrguer com queijo', 'Salgado'],
    ['SAL03', 'Pastel de carne', 'Salgado'],
    ['SAL04', 'Pastel de queijo', 'Salgado'],
    ['SAL05', 'Milho cozido na manteiga', 'Salgado'],
    ['DOC01', 'Crepe de chocolate com morango', 'Doce'],
    ['DOC02', 'Maçã do amor', 'Doce'],
    ['DOC03', 'Canjica com canela', 'Doce'],
  ].map(([cod = '', descr = '', grupo = ''], i) => ({ id: `p${i + 1}`, cod, descr, grupo, ativo: true }));
  const vendedores: Vendedor[] = [
    ['Chopp do Morro', 'Marta Lins'],
    ['Espetinho da Praça', 'Jonas Prado'],
    ['Pastelaria Estrela', 'Célia Nunes'],
    ['Doces da Serra', 'Ivo Teles'],
    ['Milho da Roça', 'Rita Campos'],
    ['Hambúrguer do Beco', 'Otávio Melo'],
    ['Sucos da Vila', 'Nádia Reis'],
  ].map(([nome = '', responsavel = ''], i) => ({ id: `v${i + 1}`, nome, responsavel, documento: '00.000.000/0000-00', fone: '(11) 90000-0000', ativo: true }));
  const usuarios: Usuario[] = [
    ['Ana Beltrão', 'CX01', 'Caixa'],
    ['Bruno Farias', 'CX02', 'Caixa'],
    ['Carla Moura', 'CX03', 'Caixa'],
    ['Davi Rocha', 'CX04', 'Caixa'],
    ['Elisa Porto', 'SUP01', 'Supervisor'],
    ['Fábio Leal', '', 'Caixa'],
    ['Gilda Matos', '', 'Caixa'],
  ].map(([nome = '', codCaixa = '', tipo = ''], i) => ({ id: `u${i + 1}`, nome, codCaixa, tipo, ativo: true }));
  const venda = (productId: string, preco: number, repasse: number, ativo = true) => ({ productId, preco, repasse, ativo });
  const barracas: Barraca[] = [
    { id: 'b1', eventId: 'e1', vendorId: 'v1', products: [venda('p1', 16, 82), venda('p2', 8, 80), venda('p3', 6, 80)], users: [{ userId: 'u6', admin: true }] },
    { id: 'b2', eventId: 'e1', vendorId: 'v2', products: [venda('p5', 14, 85), venda('p2', 8, 80)], users: [{ userId: 'u7', admin: true }] },
    { id: 'b3', eventId: 'e1', vendorId: 'v3', products: [venda('p7', 12, 84), venda('p8', 12, 84), venda('p4', 10, 80)], users: [] },
    { id: 'b4', eventId: 'e1', vendorId: 'v4', products: [venda('p10', 22, 80), venda('p11', 9, 80), venda('p12', 10, 80, false)], users: [{ userId: 'u5', admin: true }] },
    { id: 'b5', eventId: 'e1', vendorId: 'v5', products: [venda('p9', 9, 83), venda('p12', 10, 80)], users: [] },
    { id: 'b6', eventId: 'e1', vendorId: 'v6', products: [venda('p6', 28, 85), venda('p2', 8, 80)], users: [{ userId: 'u6', admin: false }] },
    { id: 'b7', eventId: 'e2', vendorId: 'v7', products: [venda('p4', 10, 80), venda('p3', 6, 80)], users: [] },
  ];
  // Umas barracas vendem mais que outras, como na festa.
  const procura = ['b1', 'b1', 'b1', 'b1', 'b2', 'b2', 'b2', 'b6', 'b6', 'b6', 'b3', 'b3', 'b4', 'b5'];

  const nomes = ['Alice', 'Bento', 'Cecília', 'Diego', 'Elaine', 'Felipe', 'Gabriela', 'Heitor', 'Isabel', 'João', 'Karen', 'Leandro', 'Mirela', 'Nicolas', 'Olívia', 'Paulo', 'Quitéria', 'Rafael', 'Sônia', 'Tiago'];
  const sobrenomes = ['Alves', 'Barros', 'Cardoso', 'Duarte', 'Esteves', 'Freitas', 'Guedes', 'Henriques'];
  const cartoes: Cartao[] = Array.from({ length: 420 }, (_, i) => ({
    id: `c${i + 1}`,
    eventId: 'e1',
    uid: `04${Math.floor(r() * 0xffffff).toString(16).toUpperCase().padStart(6, '0')}`,
    holder: i === 0 ? 'Marina Duarte' : `${um(nomes)} ${um(sobrenomes)}`,
    phone: '(11) 90000-0000',
    status: i % 53 === 9 ? 'BLOQUEADO' : 'ATIVO',
  }));

  const movimentos: Mov[] = [];
  let n = 0;
  const lancar = (c: Cartao, m: Partial<Mov> & Pick<Mov, 'type' | 'amount' | 'date' | 'time'>) =>
    movimentos.push({
      id: `m${++n}`, eventId: 'e1', cardId: c.id, cardUid: c.uid, holder: c.holder, status: 'ATIVA', note: '',
      paymentMethod: null, codCaixa: '', caixaUserId: '', barraca: '', boothId: '', produto: '', productId: '', qty: null, ...m,
    });
  const formas: Forma[] = ['PIX', 'PIX', 'PIX', 'Débito', 'Débito', 'Crédito', 'Dinheiro'];
  const hora = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
  const sorte = (max: number) => Math.floor(r() * max);
  cartoes.forEach((c, i) => {
    const date = i === 0 ? ontem : um([anteontem, anteontem, ontem, ontem, ontem, hoje, hoje]);
    const cx = usuarios[um([0, 0, 0, 1, 1, 2, 2, 3])] as Usuario;
    const carregar = (valor: number, min: number) =>
      lancar(c, { type: 'CARGA', amount: valor, date, time: hora(min), paymentMethod: um(formas), caixaUserId: cx.id, codCaixa: cx.codCaixa });
    // Abre às 12h. Duas ondas de chegada: almoço e começo da noite.
    let min = r() < 0.4 ? 12 * 60 + sorte(130) : 16 * 60 + sorte(200);
    let saldo = um([50, 50, 80, 100, 100, 150, 200]);
    carregar(saldo, min);
    if (i % 41 === 5) {
      carregar(50, min + 1);
      Object.assign(movimentos.at(-1) as Mov, { status: 'CANCELADA', note: 'Carga lançada em dobro' });
    }
    const compras = i === 0 ? 5 : 1 + sorte(6);
    for (let k = 0; k < compras; k++) {
      min = Math.min(min + 8 + sorte(55), 22 * 60 + 40);
      const b = barracas.find((x) => x.id === um(procura)) ?? (barracas[0] as Barraca);
      const p = um(b.products.filter((x) => x.ativo));
      const qty = 1 + sorte(3);
      if (p.preco * qty > saldo) {
        if (r() < 0.5) continue;
        saldo += 50;
        carregar(50, min);
        if (p.preco * qty > saldo) continue;
      }
      const cancelada = i > 0 && r() < 0.03;
      if (!cancelada) saldo -= p.preco * qty;
      lancar(c, {
        type: 'VENDA', amount: p.preco * qty, qty, date, time: hora(min + 1),
        boothId: b.id, barraca: vendedores.find((v) => v.id === b.vendorId)?.nome ?? '',
        productId: p.productId, produto: produtos.find((x) => x.id === p.productId)?.descr ?? '',
        ...(cancelada && { status: 'CANCELADA' as const, note: 'Pedido trocado no balcão' }),
      });
    }
    if (i % 11 === 7 && saldo > 0) {
      lancar(c, { type: 'ZERAMENTO', amount: saldo, date, time: hora(min + 10), caixaUserId: cx.id, codCaixa: cx.codCaixa });
    }
    if (c.status === 'BLOQUEADO') lancar(c, { type: 'BLOQUEIO', amount: 0, date, time: hora(min + 12), note: 'Titular avisou que perdeu' });
  });
  // Hoje a festa está acontecendo: nada no futuro.
  const relogio = agora().hora;
  const ateAgora = movimentos.filter((m) => m.date < hoje || m.time <= relogio);
  const sangrias = [
    { id: 's1', eventId: 'e1', caixaUserId: 'u1', date: anteontem, time: '20:30', amount: 1500, reason: 'Cofre central' },
    { id: 's2', eventId: 'e1', caixaUserId: 'u2', date: anteontem, time: '21:10', amount: 800, reason: 'Cofre central' },
    { id: 's3', eventId: 'e1', caixaUserId: 'u1', date: ontem, time: '19:45', amount: 1800, reason: 'Cofre central' },
    { id: 's4', eventId: 'e1', caixaUserId: 'u3', date: ontem, time: '18:10', amount: 200, reason: 'Troco para o caixa 4' },
  ];
  /** O que o sistema espera no caixa, para os fechamentos de exemplo. */
  const esperado = (u: string) =>
    ateAgora
      .filter((m) => m.caixaUserId === u && m.status === 'ATIVA')
      .reduce((t, m) => t + (m.type === 'CARGA' ? m.amount : m.type === 'ZERAMENTO' ? -m.amount : 0), 0) -
    sangrias.filter((x) => x.caixaUserId === u).reduce((t, x) => t + x.amount, 0);

  return {
    semeadoEm: hoje,
    cliente: {
      cnpj: '00.000.000/0000-00', nome: 'Organizadora Exemplo', contato: 'Contato Exemplo', fone: '(11) 90000-0000',
      email: 'contato@example.com', end: 'Rua Exemplo, 100', cep: '00000-000', bairro: 'Centro', cidade: 'Cidade Exemplo', uf: 'SP', logo: '',
    },
    eventos: [
      { id: 'e1', codigo: 'FESTA26', nome: 'Festa da Praça', maxCarga: 500, maxDevolucao: 200, tempoEstorno: 15, logo: '' },
      { id: 'e2', codigo: 'CARROS26', nome: 'Encontro de Carros Antigos', maxCarga: 300, maxDevolucao: 150, tempoEstorno: 20, logo: '' },
    ],
    dias: [
      { id: 'd0', eventId: 'e1', diaInicial: anteontem, horaInicial: '12:00', diaFinal: anteontem, horaFinal: '23:00' },
      { id: 'd1', eventId: 'e1', diaInicial: ontem, horaInicial: '12:00', diaFinal: ontem, horaFinal: '23:00' },
      { id: 'd2', eventId: 'e1', diaInicial: hoje, horaInicial: '12:00', diaFinal: hoje, horaFinal: '23:00' },
      { id: 'd3', eventId: 'e2', diaInicial: dia(12), horaInicial: '09:00', diaFinal: dia(12), horaFinal: '18:00' },
    ],
    produtos, vendedores, usuarios, barracas, cartoes, movimentos: ateAgora,
    sangrias,
    fechamentos: [
      { eventId: 'e1', caixaUserId: 'u3', informedAmount: esperado('u3'), status: 'FECHADO', note: '' },
      { eventId: 'e1', caixaUserId: 'u4', informedAmount: esperado('u4') - 20, status: 'FECHADO', note: 'Troco dado a mais' },
    ] as { eventId: string; caixaUserId: string; informedAmount: number; status: 'ABERTO' | 'FECHADO'; note: string }[],
    recargas: [] as Recarga[],
    seq: 1000,
  };
}
export type Banco = ReturnType<typeof semear>;
