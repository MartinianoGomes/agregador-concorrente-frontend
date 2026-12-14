# Abastece Norte

Interface React, TypeScript e Vite para o agregador distribuído. Os preços são fictícios. As reservas simuladas afetam o estoque compartilhado no servidor e não geram pagamentos.

## Executar

1. Na raiz do repositório da API, use `python -m scripts.web_local` com Python 3.10 ou superior. Outra opção, após instalar as dependências da API, é `python -m scripts.demo_api --servir`.
2. Neste repositório, com Node.js 24, execute `npm ci` e `npm run dev`.
3. Abra a URL do Vite. A página inicial usa HTTP pelo proxy de `/api` para `127.0.0.1:8000`. Em hospedagem própria, configure o mesmo encaminhamento. Para a versão isolada, acrescente `?demo` à URL.

## Preço normal e promoção

Em Belém, para gasolina comum, o Horizonte oferece 32 L de R$ 5,89 por R$ 5,59/L e o Tapajós oferece 86 L de R$ 5,95 por R$ 5,75/L. Arara e Vitória começam com a promoção concluída. Seus preços normais são informativos e não aceitam reservas.

Ao esgotar o lote, o posto volta ao preço normal no ranking. Os recibos mantêm o valor da reserva e a economia. A versão conectada usa os valores enviados pela API. Após atualizar a versão dos serviços, reinicie o laboratório para carregar a nova regra. Reiniciar descarta os pedidos simulados.

## Teste de carga e rede

Em **Simulador**, escolha de 1 a 100 usuários em **Teste de carga**. Compare 10 usuários com 0, 300 e 800 ms de atraso de rede. Cada usuário consulta os quatro postos através do agregador. A tela mostra os tempos médio, máximo e P95, além de resultados parciais, timeouts, novas tentativas e bloqueios. O gráfico guarda as cinco últimas rodadas enquanto a aba do simulador estiver aberta.

O atraso é dividido entre ida e volta. As requisições podem entrar na fila do navegador. Para medir com clientes HTTP independentes, execute `python -m experimentos.carga_http` no repositório da API. A versão offline simula os tempos localmente. No modo conectado, **Interromper** cancela a espera do navegador. O servidor ainda pode concluir chamadas já iniciadas.

O teste de carga consulta preços sem comprar. Para disputar o estoque compartilhado, escolha **Reservar**, informe um volume por pessoa e selecione de 2 a 30 participantes. Com 32 L originais, uma disputa de 30 pedidos de 2 L aprova 16 e recusa 14.

## Roteiro

- Consulte Belém e gasolina comum. Em Simulador, compare as estratégias. Marque Desligar em D, clique em Aplicar e consulte de novo. Desmarque, aplique e consulte depois de 5 s para testar a recuperação. Os controles mostram os valores locais a aplicar. Os resultados refletem a última consulta.
- Em Ofertas, escolha o posto A com saldo inicial de 32 L e dispute três pedidos de 16 L. Confira o histórico em Pedidos. Para testar uma alternativa, tente reservar mais litros que o saldo de outro posto.
- Reinicie os serviços para zerar os pedidos simulados. A prévia offline tem estado independente na aba.

## Verificação e distribuição

- `npm run lint` verifica o código com ESLint.
- `npm test` executa os testes do simulador com Node.js 24.
- `npm run build` valida os tipos e gera a aplicação em `dist/`.
- `npm run preview` serve o build localmente.

O GitHub Actions executa lint e build a cada push e pull request. O código das telas fica em `src/Online.tsx`.
