# Abastece Norte

Interface React, TypeScript e Vite para o agregador distribuído. Os preços são fictícios. As reservas simuladas afetam o estoque compartilhado no servidor e não geram pagamentos.

## Executar

1. Na raiz do repositório da API, use `python -m scripts.web_local` com Python 3.10 ou superior. Outra opção, após instalar as dependências da API, é `python -m scripts.demo_api --servir`.
2. Neste repositório, com Node.js 24, execute `npm ci` e `npm run dev`.
3. Abra a URL do Vite. A página inicial usa HTTP pelo proxy de `/api` para `127.0.0.1:8000`. Em hospedagem própria, configure o mesmo encaminhamento. Para a versão isolada, acrescente `?demo` à URL.

## Roteiro

- Consulte Belém e gasolina comum. Em Simulador, compare as estratégias. Marque Desligar em D, clique em Aplicar e consulte de novo. Desmarque, aplique e consulte depois de 5 s para testar a recuperação. Os controles mostram os valores locais a aplicar. Os resultados refletem a última consulta.
- Em Ofertas, escolha o posto A com saldo inicial de 32 L e dispute três pedidos de 16 L. Confira o histórico em Pedidos. Para testar uma alternativa, tente reservar mais litros que o saldo de outro posto.
- Reinicie os serviços para zerar os pedidos simulados. A prévia offline tem estado independente na aba.

## Verificação e distribuição

- `npm run lint` verifica o código com ESLint.
- `npm run build` valida os tipos e gera a aplicação em `dist/`.
- `npm run preview` serve o build localmente.

O GitHub Actions executa lint e build a cada push e pull request. O código das telas fica em `src/Online.tsx`.
