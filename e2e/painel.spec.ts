import { expect, test, type Page } from '@playwright/test';

const API = 'http://localhost:4174';
const post = (rota: string, corpo: unknown = {}) => fetch(API + rota, { method: 'POST', body: JSON.stringify(corpo) });
const chaves = async () => (await (await fetch(`${API}/_chaves`)).json()) as string[];

// A API falsa guarda estado: um teste por vez.
test.describe.configure({ mode: 'serial' });
test.beforeEach(async () => {
  await post('/_reset');
});

async function entrar(page: Page, onde: 'operador' | 'visitante') {
  await page.goto(onde === 'operador' ? '/#/gestao' : '/#/cartao');
  await page.getByLabel('CPF').fill('52998224725');
  await page.getByLabel('Senha', { exact: true }).fill('certa');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByLabel('CPF')).toHaveCount(0);
}

test('login recusa CPF inválido e mostra o erro do servidor', async ({ page }) => {
  await page.goto('/#/gestao');
  await page.getByLabel('CPF').fill('11111111111');
  await page.getByLabel('Senha', { exact: true }).fill('x');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('CPF inválido')).toBeVisible();
  await page.getByLabel('CPF').fill('52998224725');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('alert')).toHaveText('CPF ou senha não conferem.');
});

test('caixas: soma, filtro de data na URL e link mantém a data', async ({ page }) => {
  await entrar(page, 'operador');
  await expect(page.getByRole('heading', { name: 'Visão geral' })).toBeVisible();
  await page.getByRole('link', { name: 'Caixas', exact: true }).click();
  await expect(page.locator('.conta-saldo')).toContainText('9.420,00');
  await page.getByLabel('Data').selectOption('2026-11-24');
  await expect(page.locator('.conta-saldo')).toContainText('4.800,00');
  await page.getByRole('link', { name: 'Vendas', exact: true }).click();
  await expect(page).toHaveURL(/vendas\?data=2026-11-24/);
});

test('sangria: falha do servidor mantém o formulário e reenvia com a mesma chave', async ({ page }) => {
  await entrar(page, 'operador');
  await page.getByRole('link', { name: 'Fechar caixas' }).click();
  await page.getByRole('button', { name: 'Lançar sangria' }).click();
  const d = page.getByRole('dialog');
  await d.getByLabel('Caixa').selectOption('2');
  await d.getByLabel('Valor').fill('15000');
  await d.getByLabel('Motivo').fill('Cofre');
  const enviadas: (string | undefined)[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().endsWith('/sangrias')) enviadas.push(r.headers()['idempotency-key']);
  });
  await post('/_falhar', { rota: '/sangrias', metodo: 'POST', status: 500, vezes: 1 });
  await d.getByRole('button', { name: 'Lançar sangria' }).click();
  await expect(d.getByRole('alert')).toContainText('O servidor falhou');
  await expect(d.getByLabel('Valor')).toHaveValue('150,00');
  await d.getByRole('button', { name: 'Lançar sangria' }).click();
  await expect(d).toBeHidden();
  await expect(page.getByRole('region', { name: 'Sangrias' })).toContainText('150,00');
  expect(enviadas).toHaveLength(2);
  expect(enviadas[0]).toBeTruthy();
  expect(enviadas[0]).toBe(enviadas[1]);
});

test('fechamento exige explicação quando há diferença', async ({ page }) => {
  await entrar(page, 'operador');
  await page.getByRole('link', { name: 'Fechar caixas' }).click();
  await page.getByRole('row', { name: /CX02/ }).getByRole('button').click();
  const d = page.getByRole('dialog');
  await expect(d.getByLabel('Valor contado')).toHaveValue('');
  await d.getByLabel('Valor contado').fill('479000');
  await d.getByRole('button', { name: 'Salvar' }).click();
  await expect(d.getByText('Explique a diferença')).toBeVisible();
  await d.getByLabel('Observação').fill('Troco errado');
  await d.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByRole('row', { name: /CX02/ })).toContainText('Falta R$ 10,00');
});

test('cartão: busca por Ctrl K, cancela venda e devolve saldo', async ({ page }) => {
  await entrar(page, 'operador');
  await expect(page.locator('.conta-saldo')).toBeVisible();
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox', { name: /Número do cartão/ }).fill('04A1B212');
  await expect(page.getByRole('dialog').getByRole('option').first()).toContainText('Visitante 3');
  await page.keyboard.press('Enter');
  await expect(page.locator('.cartao-saldo')).toContainText('118,00');
  await page.getByRole('button', { name: 'Cancelar venda' }).click();
  await page.getByRole('dialog').getByLabel('Motivo').fill('Pedido errado');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar venda' }).click();
  await expect(page.locator('.cartao-saldo')).toContainText('150,00');
  await expect(page.locator('tr.cancelada')).toContainText('Pedido errado');
  await page.getByRole('button', { name: 'Devolver saldo' }).click();
  const d = page.getByRole('dialog');
  await d.getByLabel('Caixa').selectOption('1');
  await d.getByRole('button', { name: /Devolver/ }).click();
  await expect(page.locator('.cartao-saldo')).toContainText('0,00');
  await expect(page.getByRole('button', { name: 'Devolver saldo' })).toBeDisabled();
});

test('auditoria: filtros e página ficam na URL', async ({ page }) => {
  await entrar(page, 'operador');
  await page.getByRole('link', { name: 'Auditoria' }).click();
  await expect(page.getByText('1 a 50 de 128')).toBeVisible();
  await page.getByRole('button', { name: 'Próxima' }).click();
  await expect(page.getByText('51 a 100 de 128')).toBeVisible();
  await page.getByLabel('Tipo').selectOption('CARGA');
  await expect(page.getByText('1 a 50 de 64')).toBeVisible();
  await page.getByLabel(/Cartão, titular/).fill('Visitante 12');
  await expect(page).toHaveURL(/tipo=CARGA&busca=Visitante\+12/);
  await expect(page.getByText('1 a 1 de 1')).toBeVisible();
  await page.reload();
  await expect(page.getByText('1 a 1 de 1')).toBeVisible();
});

test('relatório junta todas as páginas', async ({ page }) => {
  await entrar(page, 'operador');
  await page.getByRole('link', { name: 'Relatórios' }).click();
  await page.getByRole('button', { name: 'Caixas, lançamento a lançamento' }).click();
  const tabela = page.getByRole('region', { name: 'Lançamentos dos caixas' });
  await expect(tabela.locator('tfoot')).toContainText('9.420,00');
  await expect(tabela.locator('tbody tr')).toHaveCount(65);
});

test('resposta fora do contrato vira erro que aponta o campo', async ({ page }) => {
  await entrar(page, 'operador');
  await expect(page.locator('.conta-saldo')).toBeVisible();
  await post('/_falhar', { rota: '/movimentos', vezes: 9, corpo: { items: 'abc' } });
  await page.getByRole('link', { name: 'Auditoria' }).click();
  await expect(page.getByRole('alert')).toContainText('campo "items"');
});

test('sair de um cartão aberto não derruba a tela', async ({ page }) => {
  await entrar(page, 'operador');
  await page.goto('/#/gestao/1/cartoes/1');
  await expect(page.getByRole('heading', { name: /04A1B210/ })).toBeVisible();
  await page.getByRole('link', { name: 'Fechar caixas' }).click();
  await expect(page.getByRole('heading', { name: 'Fechar caixas' })).toBeVisible();
});

test('cadastro: do evento à barraca, produto e vendedor novos num passo só', async ({ page }) => {
  await entrar(page, 'operador');
  await page.getByRole('link', { name: 'Eventos', exact: true }).click();
  await page.getByRole('link', { name: /Festa de Teste 2026/ }).click();
  await expect(page.getByRole('heading', { name: 'Dias programados' })).toBeVisible();
  await page.getByRole('link', { name: /Espetinho da Praça/ }).click();
  await expect(page.getByText('Espetinho de carne')).toBeVisible();

  // Incluir falha depois de criar: tentar de novo não cria o produto em dobro.
  await page.getByRole('button', { name: 'Incluir produto' }).click();
  await page.getByRole('button', { name: 'Produto novo' }).click();
  await page.getByLabel('Nome do produto').fill('Queijo coalho');
  await page.getByLabel('Código').fill('SAL09');
  await page.getByLabel('Preço (R$)').fill('1200');
  await page.getByLabel('Repasse à barraca (%)').fill('80');
  await post('/_falhar', { rota: '/barracas/2/produtos', metodo: 'PUT', status: 500, vezes: 1 });
  await page.getByRole('button', { name: 'Salvar produto' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByRole('button', { name: 'Salvar produto' }).click();
  await expect(page.getByRole('heading', { name: 'Queijo coalho' })).toBeVisible();
  const produtos = (await (await fetch(`${API}/produtos`)).json()) as { descr: string }[];
  expect(produtos.filter((p) => p.descr === 'Queijo coalho')).toHaveLength(1);

  await page.getByRole('button', { name: 'Incluir vendedor' }).click();
  await page.getByRole('button', { name: 'Pessoa nova' }).click();
  await page.getByLabel('Nome completo').fill('Vendedora Nova');
  await page.getByLabel('CPF').fill('52998224725');
  await page.getByLabel('Senha de acesso').fill('segredo');
  await page.getByRole('dialog').getByRole('button', { name: 'Incluir vendedor' }).click();
  await expect(page.getByText('Vendedora Nova')).toBeVisible();

  const chave = page.getByRole('switch', { name: 'Queijo coalho à venda' });
  await chave.click();
  await expect(chave).not.toBeChecked();
  await page.reload();
  await expect(chave).not.toBeChecked();
});

test('gráficos mostram valores com mouse e teclado', async ({ page }) => {
  await entrar(page, 'operador');
  const g = page.getByRole('group', { name: /por hora/ });
  await g.focus();
  await page.keyboard.press('ArrowRight');
  const dica = page.locator('.dica');
  await expect(dica).toContainText('R$');
  await g.hover();
  await expect(dica).toContainText('Consumo');
  await expect(page.locator('.rosca').first()).toContainText('PIX');
});

test('dica das barras fica por cima da placa vizinha', async ({ page }) => {
  await entrar(page, 'operador');
  for (const tela of ['Caixas', 'Vendas']) {
    await page.getByRole('link', { name: tela, exact: true }).click();
    await expect(page.getByRole('heading', { name: tela, level: 1 })).toBeVisible();
    await page.locator('.barras li').first().locator('.barras-trilho i').last().hover();
    const dica = page.locator('.dica');
    await expect(dica).toContainText('R$');
    const visivel = await dica.evaluate((el: HTMLElement) => {
      el.style.pointerEvents = 'auto';
      const r = el.getBoundingClientRect();
      const pontos = [r.left + 6, r.left + r.width / 2, r.right - 6];
      return r.right <= innerWidth && pontos.every((x) => el.contains(document.elementFromPoint(x, r.top + r.height / 2)));
    });
    expect(visivel, tela).toBe(true);
    await page.mouse.move(0, 0);
    await expect(dica).toHaveCount(0);
  }
});

test('recarregar qualquer tela não dá 404', async ({ page }) => {
  await entrar(page, 'operador');
  await page.getByRole('link', { name: 'Auditoria' }).click();
  const r = await page.reload();
  expect(r?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Auditoria' })).toBeVisible();
});

test('401 volta para o login', async ({ page }) => {
  await entrar(page, 'operador');
  await expect(page.locator('.conta-saldo')).toBeVisible();
  await post('/_falhar', { rota: '/movimentos', status: 401, vezes: 1 });
  await page.getByRole('link', { name: 'Auditoria' }).click();
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
});

test.describe('visitante no celular', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test('recarga: limite, PIX, volta do banco e saldo novo', async ({ page }) => {
    await entrar(page, 'visitante');
    await page.getByRole('link', { name: /Festa de Teste/ }).click();
    await page.getByRole('link', { name: 'Recarga', exact: true }).click();
    await page.getByLabel(/digite o valor/).fill('200');
    await page.getByRole('button', { name: /Gerar PIX/ }).click();
    await expect(page.getByText('O mínimo é')).toBeVisible();
    await page.getByRole('button', { name: '50 reais' }).click();
    await page.getByRole('button', { name: /Gerar PIX de R\$\s50,00/ }).click();
    await expect(page.getByRole('heading', { name: /Pague/ })).toBeVisible();
    expect(await chaves()).toHaveLength(1);
    await page.reload();
    await expect(page.getByRole('heading', { name: /Pague/ })).toBeVisible();
    await post('/_pagar');
    await expect(page.getByRole('heading', { name: /50,00 no cartão/ })).toBeVisible();
    await expect(page.getByText(/Saldo agora/)).toContainText('135,50');
  });

  test('cartão: o olho esconde e mostra o saldo, e lembra', async ({ page }) => {
    await entrar(page, 'visitante');
    await page.goto('/#/cartao/e/1');
    const saldo = page.locator('.carteira h1');
    await expect(saldo).toContainText('85,50');
    await page.getByRole('button', { name: 'Ocultar saldo' }).click();
    await expect(saldo).toHaveText('R$ ••••');
    await page.reload();
    await expect(saldo).toHaveText('R$ ••••');
    await page.getByRole('button', { name: 'Mostrar saldo' }).click();
    await expect(saldo).toContainText('85,50');
  });

  test('cardápio: filtro ligado continua legível com o mouse em cima', async ({ page }) => {
    await entrar(page, 'visitante');
    await page.goto('/#/cartao/e/1/cardapio');
    const filtro = page.getByRole('group', { name: 'Categoria' }).getByRole('button').nth(1);
    await filtro.click();
    await expect(filtro).toHaveAttribute('aria-pressed', 'true');
    await expect(filtro).toHaveCSS('background-color', 'rgb(11, 79, 92)');
    await expect(filtro).toHaveCSS('color', 'rgb(255, 255, 255)');
  });

  test('pagar: troca o código e avisa o débito', async ({ page }) => {
    await entrar(page, 'visitante');
    await page.goto('/#/cartao/e/1/pagar');
    await expect(page.locator('.pagar-codigo')).toHaveText('EV-9482-7001');
    await post('/_debitar', { valor: 16 });
    await expect(page.getByText(/Saíram R\$\s16,00/)).toBeVisible();
    await expect(page.locator('.pagar-codigo')).toHaveText('EV-9482-7002');
  });

  test('nenhuma tela estoura a largura', async ({ page }) => {
    await entrar(page, 'operador');
    for (const t of ['resumo', 'caixas', 'vendas', 'cartoes/1', 'fechamento', 'auditoria', 'relatorios', 'eventos', 'evento', 'evento/barracas/1']) {
      await page.goto(`/#/gestao/1/${t}`);
      // Só o # muda, e isso não recarrega: garante que a tela medida é a nova.
      await page.reload();
      await expect(page.locator('#conteudo h1')).toBeVisible();
      await expect(page.locator('.esqueleto')).toHaveCount(0);
      const sobra = await page.evaluate(() => document.querySelector('#conteudo')!.scrollWidth - document.querySelector('#conteudo')!.clientWidth);
      expect(sobra, t).toBeLessThanOrEqual(0);
    }
  });
});
