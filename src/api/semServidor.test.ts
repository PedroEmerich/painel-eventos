import { expect, test } from 'vitest';
import * as g from './gestao';
import * as v from './visitante';

test('sem servidor, toda leitura de tela responde vazia e dentro do contrato', async () => {
  const [ev] = await g.getEventos();
  expect(ev?.nome).toBe('');
  const id = ev?.id ?? '';
  const f = { page: 1 };
  const listas = await Promise.all([
    g.getDias(id), g.getVendedores(), g.getProdutos(), g.getUsuarios(), g.getBarracas(id), g.getSangrias(id, ''), v.getCardapio(id),
  ]);
  for (const l of listas) expect(l).toEqual([]);
  expect((await g.getMovimentos(id, f)).total).toBe(0);
  expect((await g.getCartoes(id, { busca: '', page: 1 })).items).toEqual([]);
  expect((await g.getCaixas(id, '')).totais.saldo).toBe(0);
  expect((await g.getVendas(id, '')).totais.bruto).toBe(0);
  expect((await g.getResumo(id, '')).horas).toEqual([]);
  expect((await g.getOrganizador()).nome).toBe('');
  expect(await v.getEventos()).toHaveLength(1);
  expect((await v.getCartao(id)).saldo).toBe(0);
  expect((await v.getExtrato(id, { tipo: '', page: 1, pageSize: 4 })).total).toBe(0);
});

test('sem servidor, escrita avisa que nada foi salvo', async () => {
  await expect(g.criarBarraca('x', '1')).rejects.toThrow('Nada foi salvo');
});
