# painel-eventos

Front-end do GateVendas. Duas áreas no mesmo projeto, baixadas em separado:

- `/gestao`: organizador e supervisor. Caixas, vendas, cartões, fechamento, auditoria, relatórios e cadastros.
- `/cartao`: visitante, no celular. Saldo, recarga PIX, QR de pagamento, cardápio e extrato.

Não há backend nem dado de exemplo aqui. Sem `VITE_API_URL`, o site mostra "API não configurada".

## Rodar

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
