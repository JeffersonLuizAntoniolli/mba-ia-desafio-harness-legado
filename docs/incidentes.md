# Incidentes reais da implementação

## 1. Resolução de tipos a partir da pasta errada
O primeiro orquestrador criou o programa TypeScript do front a partir da raiz sem informar configFilePath. Acusou falsamente falta de vite/client, embora npm ci tivesse concluído. A saída ficou em /tmp/balcao-gates-inicial.log durante a sessão. O harness passou a fornecer o caminho absoluto de cada tsconfig ao compilador; a mesma base deixou de apresentar esse falso positivo.

Prevenção: resolução por projeto no gate G1. Commit: f50089b.

## 2. Leitura errada do relatório do Vitest
O agente presumiu que --reporter=json escreveria JSON no stdout. Vitest 5 escreveu um arquivo e imprimiu apenas seu caminho; o resumo apareceu como “? testes”. A verificação poderia perder o arquivo do teste com falha.

Prevenção: o gate G3 fornece --outputFile em uma pasta temporária exclusiva, lê o JSON desse arquivo e também reprova relatório ausente/inválido. Commit: f50089b. O kit oficial verifica um teste intencionalmente falho para confirmar o ID e o arquivo na saída.

## 3. Subida sem verificar conflito de porta e prontidão
Ao seguir o README original, o agente tentou publicar Postgres em 5432, já usada por outro desafio. Depois de aplicar override temporário em 5549, tentou migrations imediatamente: P1001. Repetir depois da prontidão funcionou. Esses erros estão registrados na baseline.

Prevenção implementada: reserva automática de portas pelo Docker, healthcheck do Postgres e dependência service_healthy antes das migrations. Commit: ad9d48e.

## 4. Arquivo omitido em ciclos sobrepostos
Na revisão final, o agente identificou que o DFS inicial encontrava o ciclo, mas podia omitir um membro quando havia os caminhos A → B → A e A → C → B. Ao visitar C, B já estava marcado como concluído. O gate reprovava, mas a lista de arquivos era incompleta.

Prevenção: G9 passou a calcular componentes fortemente conexos pelo algoritmo de Tarjan, reportando todos os membros. Foram acrescentados testes de ciclos sobrepostos com import type, autoimport e grafo sem ciclo: 3/3 passaram. Os gates completos e as 19 violações do kit oficial também foram revalidados. Commit: 771965b.
