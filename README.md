# painel-eventos

Front-end do GateVendas. Duas áreas no mesmo projeto, baixadas em separado:

- `/gestao`: organizador e supervisor. Caixas, vendas, cartões, fechamento, auditoria, relatórios e cadastros.
- `/cartao`: visitante, no celular. Saldo, recarga PIX, QR de pagamento, cardápio e extrato.

O backend está em desenvolvimento em outro lugar. Até ele chegar, use a demonstração.

## Ver com dados fictícios

```bash
npm install
```

```bash
npm run demo
```

Abre sem login. Os dados ficam só no navegador, e "Zerar dados" volta ao começo.

No GitHub Pages: em Settings, Pages, Source, escolha **GitHub Actions**. Cada envio para `main` publica a demonstração.

### Tirar a demonstração

Para usar o backend real basta `npm run build` com `VITE_API_URL`: o pacote sai sem dado fictício e com login.
Para apagar de vez: remova `src/demo/`, `.env.demo` e os trechos com `DEMO` (`grep -rn DEMO src`).

## Rodar com o backend

Node 20.19 ou mais novo.

```bash
npm install
```

```bash
cp .env.example .env
```

Ajuste `API_PROXY` no `.env` para o endereço do backend.

```bash
npm run dev
```

## Conferir

```bash
npm test
```

```bash
npm run e2e
```

O e2e sobe uma API falsa (`e2e/api-falsa.mjs`), que fica fora do pacote publicado. Na primeira vez, em máquina
nova: `npx playwright install chromium`.

## Publicar

`npm run build` gera `dist/`. O servidor precisa devolver `index.html` para qualquer rota e usar HTTPS
(copiar PIX e manter a tela acesa dependem disso).

## Onde mexer

- `src/api/`: rotas e formato das respostas. Contrato em [docs/API.md](docs/API.md).
- `src/lib/http.ts`: token, tempo limite e erros.
- `src/estilo.css`: cores e medidas, no topo do arquivo.
