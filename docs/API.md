# Contrato de API

O que o front espera do backend. A fonte é `src/api/schemas.ts` (formato das respostas) e
`src/api/gestao.ts` / `src/api/visitante.ts` (rotas).

**Este contrato foi deduzido** dos campos usados nos dois protótipos do Google Sites. O backend real
não estava disponível. Rota ou campo diferente se ajusta em `src/api/`; as telas não mudam se o
formato final for o mesmo.

## Regras gerais

- JSON. `Authorization: Bearer <token>` em tudo, menos em `/auth/*`.
- Dinheiro em reais, decimal: `150.00` ou `"150.00"`. Data `AAAA-MM-DD`. Hora `HH:MM`, no horário do evento.
- Id: número ou texto. Sim/não: `true/false` ou `"S"/"N"` na resposta; o front envia `"S"/"N"`.
- Página: `?page=1&pageSize=50` devolve `{ items, page, pageSize, total }`. `pageSize` da resposta é o realmente usado.
- `data` ausente = evento inteiro.
- Erro: status HTTP + `{ "mensagem": "...", "campos": { "nomeDoCampo": "..." } }`. `campos` marca o campo no formulário.
- `401` encerra a sessão no front. Exceção: login.
- **`Idempotency-Key`**: chega nas rotas marcadas com 🔑. Mesma chave = mesma operação: não aplicar de novo,
  devolver a resposta da primeira vez. O front avisa o operador de que repetir é seguro, então isso é obrigatório.
- Espera máxima do front: 15 s. GET repete até 2 vezes em falha de rede, 429 ou 5xx. Escrita nunca repete sozinha.
- Permissão e limites (carga máxima, devolução máxima, prazo de estorno) valem no servidor. O front só antecipa o aviso.

## Login

| Rota | Envia | Devolve |
|---|---|---|
| `POST /auth/operadores/login` | `cpf, senha` | `{ token, usuario: { nome } }` |
| `POST /auth/visitantes/login` | `cpf, senha` | igual |
| `POST /auth/visitantes` | `nome, cpf, fone, email, senha` | igual |
| `POST /auth/visitantes/senha/codigo` | `identificador` (CPF ou e-mail) | vazio, exista o cadastro ou não |
| `POST /auth/visitantes/senha` | `identificador, codigo, senha` | vazio |

CPF vai só com números no login e no cadastro do visitante.

## Gestão

| Rota | Uso |
|---|---|
| `GET, PUT /cliente` | Organizador |
| `GET, POST /eventos`, `PUT /eventos/:id` | Eventos. A tela de cartões busca também os dias e as barracas de cada um |
| `GET, POST /eventos/:id/dias`, `PUT, DELETE .../dias/:diaId` | Dias |
| `GET, POST /vendedores`, `/produtos`, `/usuarios` | Cadastros. Nunca devolver senha |
| `GET, POST /eventos/:id/barracas`, `DELETE .../barracas/:bid` | Barracas. POST envia `vendorId` |
| `PUT, DELETE .../barracas/:bid/produtos/:productId` | `preco, repasse, ativo` |
| `PUT, DELETE .../barracas/:bid/usuarios/:userId` | `admin` |
| `GET /eventos/:id/caixas?data` | Totais e linha por caixa, com `fechamento` ou `null` |
| `GET /eventos/:id/vendas?data` | Totais, por barraca e por produto |
| `GET /eventos/:id/resumo?data` | Totais e por dia. Opcional: `horas: [{ date, hora: "18:00", cargas, vendas }]`, uma linha por hora de festa, inclusive as zeradas. Sem ela, o gráfico por hora não aparece |
| `GET /eventos/:id/cartoes?busca&page&pageSize`, `GET .../cartoes/:cid` | Cartões com `saldo` |
| `GET /eventos/:id/movimentos?data&cardId&type&status&busca&page&pageSize` | `type` aceita lista: `CARGA,VENDA`. Mais novo primeiro, ordem estável |
| 🔑 `POST .../movimentos/:mid/cancelamento` | `motivo` |
| 🔑 `PATCH .../movimentos/:mid` | `paymentMethod` **ou** `amount` |
| 🔑 `POST .../cartoes/:cid/bloqueio` e `/desbloqueio` | `motivo` |
| 🔑 `POST .../cartoes/:cid/transferencia` | `uidDestino, motivo`. Devolve o cartão de destino. Origem fica bloqueada |
| 🔑 `POST .../cartoes/:cid/zeramento` | `caixaUserId, saldoEsperado`. Saldo mudou? Responda 409 |
| `GET .../sangrias?data`, `DELETE .../sangrias/:sid` | Lista simples |
| 🔑 `POST .../sangrias`, `PUT .../sangrias/:sid` | `caixaUserId, date, time, amount, reason` |
| 🔑 `PUT .../fechamentos/:caixaUserId` | `informedAmount, status, note` |

Contas esperadas, iguais às do protótipo:

- `cargas` = PIX + débito + crédito + dinheiro, só ativas. `estornos` = cargas canceladas, fora da conta.
- `saldo` do caixa = `cargas` − `devolucoes` − `sangrias`.
- `liquido` = `bruto` − `repasse`. Só vendas ativas.
- `saldoCartoes` = `cargas` − `consumo` − `devolucoes`.

## Visitante

| Rota | Uso |
|---|---|
| `GET /visitante/eventos` | Lista com `periodo` (texto pronto), `situacao` e `saldo` |
| `GET /visitante/eventos/:id/cartao` | Saldo, situação, `recargaMin`, `recargaMax`. Consultada a cada 3 a 10 s |
| `GET .../cardapio` | Itens com `barraca`, `preco`, `disponivel` |
| `GET .../extrato?tipo&page&pageSize` | `tipo`: `CREDITO`, `DEBITO` ou ausente. Mais `totalCreditos`, `totalDebitos` |
| 🔑 `POST .../recargas` | `amount`. Devolve a cobrança com `copiaECola` e `expiraEmSegundos` |
| `GET .../recargas/:rid` | Consultada a cada 3 s até sair de `PENDENTE` |
| `POST .../qrcode` | `{ payload, codigo, expiraEmSegundos }` |

`payload` do QR tem de ser gerado e assinado no servidor, de uso único e vida curta. Os protótipos montavam o
código no navegador com CPF e número aleatório: qualquer um falsificaria.
