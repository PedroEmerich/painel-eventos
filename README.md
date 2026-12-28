# painel-eventos

Front-end do GateVendas. Duas áreas no mesmo projeto, baixadas em separado:

- `/gestao`: organizador e supervisor. Caixas, vendas, cartões, fechamento, auditoria, relatórios e cadastros.
- `/cartao`: visitante, no celular. Saldo, recarga PIX, QR de pagamento, cardápio e extrato.

Endereços usam `#` (`/#/gestao`), então recarregar uma tela nunca dá 404, em qualquer hospedagem.

## Sem o backend

Enquanto `VITE_API_URL` não estiver definida, as telas abrem sem login e com **dados fictícios** (`src/demo/`).
A tela não avisa que são fictícios. Tudo fica só no navegador e recomeça quando o dia vira. Para recomeçar antes, use uma janela anônima.

Com a variável definida, o login volta e o pacote sai sem nenhum dado fictício. Para apagar de vez: remova `src/demo/`
e a função `buscar` em `src/lib/http.ts`.

```bash
npm install
```

```bash
npm run dev
```

## GitHub Pages

Cada envio para `main` testa, monta e publica o site. Em Settings, Pages, Source, prefira **GitHub Actions**:
com "Deploy from a branch" o GitHub também publica o código cru, e o robô precisa esperar para publicar por cima.

Backend pronto: em Settings, Secrets and variables, Actions, aba Variables, crie `VITE_API_URL` com o endereço
(HTTPS e com CORS liberado para o site) e rode "Publicar site" de novo. O login volta sozinho.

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

`npm run build` gera `dist/`. Qualquer servidor de arquivos serve. Use HTTPS
(copiar PIX e manter a tela acesa dependem disso).

## Onde mexer

- `src/api/`: rotas e formato das respostas. Contrato em [docs/API.md](docs/API.md).
- `src/lib/http.ts`: token, tempo limite e erros.
- `src/estilo.css`: cores, vidro e sombras, no topo do arquivo.
- `src/ui/graficos.tsx`: gráficos em SVG, sem biblioteca.
