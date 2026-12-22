import { expect, test } from 'vitest';
import * as g from '../api/gestao';
import * as v from '../api/visitante';

test('dados fictícios seguem o contrato e as contas batem', async () => {
  const id = 'e1';
  const [cx, vd, rs] = await Promise.all([g.getCaixas(id, ''), g.getVendas(id, ''), g.getResumo(id, '')]);
  expect(rs.totais.cargas).toBeGreaterThan(10_000);
  expect(rs.totais.cargas).toBeCloseTo(cx.totais.cargas, 2);
  expect(rs.totais.consumo).toBeCloseTo(vd.totais.bruto, 2);
  expect(rs.horas.reduce((s, h) => s + h.cargas, 0)).toBeCloseTo(rs.totais.cargas, 2);
  expect(cx.caixas.find((c) => c.userId === 'u4')).toMatchObject({ fechamento: { status: 'FECHADO' } });
  const cartoes = (await g.getCartoes(id, { busca: '', page: 1 })).items;
  expect(Math.min(...cartoes.map((c) => c.saldo))).toBeGreaterThanOrEqual(0);
  await Promise.all([g.getOrganizador(), g.getDias(id), g.getBarracas(id), g.getSangrias(id, ''), g.getMovimentos(id, { page: 1 }), v.getEventos()]);
  await Promise.all([v.getCartao(id), v.getCardapio(id), v.getExtrato(id, { tipo: '', page: 1, pageSize: 30 }), v.gerarQr(id)]);
}, 15_000);
