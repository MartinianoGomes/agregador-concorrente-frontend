# Abastece Norte

Comparador de combustíveis da Região Norte em React, TypeScript e Vite. A interface simula quatro serviços independentes, preços promocionais e pedidos concorrentes. Todos os dados são fictícios. Não há chamadas à API, pagamentos ou reservas reais.

## Executar localmente

Use Node.js 24 e npm. Na raiz do repositório, execute

```sh
npm ci
npm run dev
```

Abra o endereço indicado pelo Vite, normalmente http://localhost:5173/. Use a página inicial para acessar as três telas.

## Testar o simulador

1. Em **Ofertas**, escolha cidade, combustível e estratégia. Compare o tempo concorrente (maior duração) com o sequencial (soma das durações).
2. Em **Simulador**, desligue um serviço ou ajuste o atraso acima de 1.000 ms. Clique em **Consultar preços**. A primeira falha gera uma nova tentativa. Se ambas falharem, o circuito passa de CLOSED a OPEN e as consultas seguintes ignoram esse serviço por cinco segundos. Confira o registro e os resultados parciais em **Ofertas**.
3. Restaure as configurações e aguarde HALF-OPEN. Consulte novamente para testar a recuperação. Uma resposta válida fecha o circuito.
4. Em **Comprar**, simule outro cliente levando todo o saldo. Confira o próximo posto com litros suficientes e confirme a nova oferta. Em **Pedidos**, confira a ordem de chegada e os saldos. Pedidos sem saldo suficiente são recusados integralmente.

O estoque é separado por posto, cidade e combustível. Recarregar a página reinicia a simulação, inclusive o histórico. A fila é local à aba e não sincroniza compradores reais.

## Verificação e distribuição

- `npm run lint` verifica o código com ESLint.
- `npm run build` valida os tipos e gera a aplicação em `dist/`.
- `npm run preview` serve o build localmente.

O GitHub Actions executa lint e build a cada push e pull request. O código das telas fica em `src/App.tsx` e `src/Purchase.tsx`. As regras de consulta e os dados simulados ficam em `src/model.ts`.
