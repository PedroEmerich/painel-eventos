/** Dados fictícios da demonstração. Pessoas, barracas e valores inventados. */
import type { Forma, Movimento } from '../api/schemas';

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
  const [ontem, hoje] = [dia(-1), dia(0)];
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
  ].map(([nome = '', responsavel = ''], i) => ({ id: `v${i + 1}`, nome, responsavel, documento: '00.000.000/0000-00', fone: '(11) 90000-0000', ativo: true }));
  const usuarios: Usuario[] = [
    ['Ana Beltrão', 'CX01', 'Caixa'],
    ['Bruno Farias', 'CX02', 'Caixa'],
    ['Carla Moura', 'CX03', 'Caixa'],
    ['Davi Rocha', 'SUP01', 'Supervisor'],
    ['Elisa Porto', '', 'Caixa'],
    ['Fábio Leal', '', 'Caixa'],
  ].map(([nome = '', codCaixa = '', tipo = ''], i) => ({ id: `u${i + 1}`, nome, codCaixa, tipo, ativo: true }));
  const venda = (productId: string, preco: number, repasse: number, ativo = true) => ({ productId, preco, repasse, ativo });
  const barracas: Barraca[] = [
    { id: 'b1', eventId: 'e1', vendorId: 'v1', products: [venda('p1', 16, 82), venda('p2', 8, 80), venda('p3', 6, 80)], users: [{ userId: 'u5', admin: true }] },
    { id: 'b2', eventId: 'e1', vendorId: 'v2', products: [venda('p5', 14, 85), venda('p6', 28, 85), venda('p2', 8, 80)], users: [{ userId: 'u6', admin: true }] },
    { id: 'b3', eventId: 'e1', vendorId: 'v3', products: [venda('p7', 12, 84), venda('p8', 12, 84), venda('p4', 10, 80)], users: [] },
    { id: 'b4', eventId: 'e1', vendorId: 'v4', products: [venda('p10', 22, 80), venda('p11', 9, 80), venda('p12', 10, 80, false)], users: [{ userId: 'u4', admin: true }] },
  ];

  const nomes = ['Alice', 'Bento', 'Cecília', 'Diego', 'Elaine', 'Felipe', 'Gabriela', 'Heitor', 'Isabel', 'João', 'Karen', 'Leandro', 'Mirela', 'Nicolas', 'Olívia', 'Paulo', 'Quitéria', 'Rafael', 'Sônia', 'Tiago'];
  const sobrenomes = ['Alves', 'Barros', 'Cardoso', 'Duarte', 'Esteves', 'Freitas', 'Guedes', 'Henriques'];
  const cartoes: Cartao[] = Array.from({ length: 140 }, (_, i) => ({
    id: `c${i + 1}`,
    eventId: 'e1',
    uid: `04${Math.floor(r() * 0xffffff).toString(16).toUpperCase().padStart(6, '0')}`,
    holder: i === 0 ? 'Visitante Demonstração' : `${um(nomes)} ${um(sobrenomes)}`,
    phone: '(11) 90000-0000',
    status: i % 37 === 9 ? 'BLOQUEADO' : 'ATIVO',
  }));

  const movimentos: Mov[] = [];
  let n = 0;
  const lancar = (c: Cartao, m: Partial<Mov> & Pick<Mov, 'type' | 'amount' | 'date' | 'time'>) =>
    movimentos.push({
      id: `m${++n}`, eventId: 'e1', cardId: c.id, cardUid: c.uid, holder: c.holder, status: 'ATIVA', note: '',
      paymentMethod: null, codCaixa: '', caixaUserId: '', barraca: '', boothId: '', produto: '', productId: '', qty: null, ...m,
    });
  const formas: Forma[] = ['PIX', 'PIX', 'PIX', 'Débito', 'Débito', 'Crédito', 'Dinheiro'];
  const hora = (h: number) => `${String(h).padStart(2, '0')}:${String(Math.floor(r() * 60)).padStart(2, '0')}`;
  cartoes.forEach((c, i) => {
    const date = i % 5 < 2 ? ontem : hoje;
    let saldo = um([50, 80, 100, 100, 150, 200]);
    const cx = usuarios[i % 3] as Usuario;
    lancar(c, { type: 'CARGA', amount: saldo, date, time: hora(12 + Math.floor(r() * 4)), paymentMethod: um(formas), caixaUserId: cx.id, codCaixa: cx.codCaixa });
    const compras = i === 0 ? 3 : Math.floor(r() * 5);
    for (let k = 0; k < compras; k++) {
      const b = um(barracas);
      const p = um(b.products.filter((x) => x.ativo));
      const qty = 1 + Math.floor(r() * 3);
      if (p.preco * qty > saldo) continue;
      const cancelada = i > 0 && r() < 0.04;
      if (!cancelada) saldo -= p.preco * qty;
      lancar(c, {
        type: 'VENDA', amount: p.preco * qty, qty, date, time: hora(16 + k),
        boothId: b.id, barraca: vendedores.find((v) => v.id === b.vendorId)?.nome ?? '',
        productId: p.productId, produto: produtos.find((x) => x.id === p.productId)?.descr ?? '',
        ...(cancelada && { status: 'CANCELADA' as const, note: 'Pedido trocado no balcão' }),
      });
    }
    if (i % 23 === 7 && saldo > 0) {
      lancar(c, { type: 'ZERAMENTO', amount: saldo, date, time: hora(21), caixaUserId: cx.id, codCaixa: cx.codCaixa });
    }
    if (c.status === 'BLOQUEADO') lancar(c, { type: 'BLOQUEIO', amount: 0, date, time: hora(22), note: 'Titular avisou que perdeu' });
  });

  return {
    cliente: {
      cnpj: '00.000.000/0000-00', nome: 'Organizadora Exemplo', contato: 'Contato Exemplo', fone: '(11) 90000-0000',
      email: 'contato@example.com', end: 'Rua Exemplo, 100', cep: '00000-000', bairro: 'Centro', cidade: 'Cidade Exemplo', uf: 'SP', logo: '',
    },
    eventos: [
      { id: 'e1', codigo: 'FESTA26', nome: 'Festa da Praça', maxCarga: 500, maxDevolucao: 200, tempoEstorno: 15, logo: '' },
      { id: 'e2', codigo: 'CARROS26', nome: 'Encontro de Carros Antigos', maxCarga: 300, maxDevolucao: 150, tempoEstorno: 20, logo: '' },
    ],
    dias: [
      { id: 'd1', eventId: 'e1', diaInicial: ontem, horaInicial: '12:00', diaFinal: ontem, horaFinal: '23:00' },
      { id: 'd2', eventId: 'e1', diaInicial: hoje, horaInicial: '12:00', diaFinal: hoje, horaFinal: '23:00' },
      { id: 'd3', eventId: 'e2', diaInicial: dia(12), horaInicial: '09:00', diaFinal: dia(12), horaFinal: '18:00' },
    ],
    produtos, vendedores, usuarios, barracas, cartoes, movimentos,
    sangrias: [
      { id: 's1', eventId: 'e1', caixaUserId: 'u1', date: ontem, time: '20:30', amount: 150, reason: 'Cofre central' },
      { id: 's2', eventId: 'e1', caixaUserId: 'u2', date: hoje, time: '18:10', amount: 100, reason: 'Troco para o caixa 3' },
    ],
    fechamentos: [] as { eventId: string; caixaUserId: string; informedAmount: number; status: 'ABERTO' | 'FECHADO'; note: string }[],
    recargas: [] as Recarga[],
    seq: 1000,
  };
}
export type Banco = ReturnType<typeof semear>;
