# Validação final do harness

Validação local concluída em 02/12/2026 (America/Sao_Paulo). Ambiente: Ubuntu/WSL 2, Node.js 22.23.5, Docker Desktop com Compose v2. O modo fake foi usado em todos os fluxos; nenhuma chave de IA é necessária.

## Resultado

| Verificação | Resultado observado |
|---|---|
| Baseline original | 33 unitários e 51 testes caixa-preta passaram antes da refatoração; problemas de ambiente estão em BASELINE.md |
| Gates completos G1–G12 | Nenhuma violação; 33 unitários da API passaram |
| Kit oficial de violações | 19/19 violações bloqueadas, código não zero e ID/arquivo reportados; repetido após o ajuste final de G9 |
| Regras próprias | G11 e G12 reprovaram seus exemplos versionados com ID e caminho; arquivos aplicados foram removidos pelo teste |
| Detector de ciclos | 3/3 testes: ciclos sobrepostos com import type, autoimport e dependência compartilhada sem ciclo |
| Clone limpo | `git clone` local do repositório commitado e `npm run up`, sem copiar .env ou node_modules e sem instalação manual por projeto |
| Repetição de up | Concluiu sem conflito de porta e sem duplicar seed |
| Segunda worktree | API, front, worker, banco, volume e uploads separados da cópia A |
| Contrato oficial em A | 51/51 testes, em 8 arquivos, usando blackbox de clone independente da base oficial |
| Contrato oficial em B | 51/51 testes, em 8 arquivos, usando a mesma suíte oficial intacta |
| Hook em clone limpo | Duas tentativas reais de commit bloqueadas: erro de tipo G1 e variável sem uso G2; HEAD permaneceu igual, e os arquivos de teste foram retirados |
| Front nas duas cópias | Login de cliente e criação de chamado realizados no navegador; triagem Financeiro/Urgente observada em menos de 15 segundos |
| Isolamento de dados | Cada API respondeu 404 para o ID do chamado criado na outra cópia |
| Isolamento de anexos | TXT de 57 bytes enviado pelo front A, baixado com conteúdo igual e encontrado somente na pasta de uploads A |
| Down independente | B foi desligada e A continuou com `/api/health` HTTP 200 |
| Reinício com persistência | B subiu novamente; contagens preservadas (43 usuários e 60 chamados após a suíte); chamado próprio e isolamento confirmados outra vez |
| Material oficial | `blackbox/` e `kit-gates/` sem alterações em relação à base `e515681` |
| Documentação e arquivos locais | AGENTS com 37 linhas; CLAUDE aponta para AGENTS; .env, .local e node_modules fora do versionamento |

## Evidências das duas cópias

As portas abaixo foram atribuídas pelo Docker durante esta execução. São evidências, não valores para configurar ou assumir em uma execução futura.

| Recurso | Cópia A (clone limpo) | Cópia B (worktree) |
|---|---|---|
| Pasta WSL | `/root/projetos/balcao-validacao-a` | `/root/projetos/balcao-validacao-b` |
| Projeto Compose | `balcao-4aaf309e8370` | `balcao-1c776329fc10` |
| API durante os testes | `http://localhost:45927` | `http://localhost:45963` |
| Front durante os testes | `http://localhost:45928` | `http://localhost:45964` |
| Porta Postgres | 45922 | 45950 |
| Volume | `balcao-4aaf309e8370_pgdata` | `balcao-1c776329fc10_pgdata` |
| Uploads | `.local/uploads` da cópia A | `.local/uploads` da cópia B |
| Chamado criado no front | `c7e5cfa9-740b-456d-9d50-b41d58710563` | `96343135-f166-4295-b09c-a6f45555323a` |

Em A, foi usado o título **Fatura em dobro, urgente** e a descrição **Paguei duas vezes a mesma fatura.** Em B, o título recebeu o sufixo **— cópia B**, com a mesma descrição. Ambos chegaram a `category=billing` e `priority=urgent`. O arquivo de A foi `balcao-comprovante.txt`, contendo apenas texto fictício de validação.

As contagens após a suíte incluem registros criados pelos próprios testes; não são o tamanho da seed. O reinício não limpou esses registros. Ao concluir, as duas cópias de validação foram paradas com seu próprio `npm run down`, preservando volumes e anexos.

## Como reproduzir

1. Em um clone limpo, execute `npm run up`. Guarde os endereços impressos e confira `.local/state.json`.
2. Execute `npm run up` novamente. Execute `npm run gates`, `node scripts/test-own-rules.mjs` e `node --test scripts/architecture.test.mjs`.
3. Com o Git limpo, execute `bash kit-gates/verificar.sh . "npm run gates"`. O resultado esperado é 19 violações barradas.
4. Crie uma segunda worktree conforme o README e execute `npm run up` nela. Compare os dois state.json: projeto, portas, volume e uploads devem ser distintos.
5. Clone a base oficial em uma terceira pasta, execute `npm ci` em `blackbox/` e rode `API_URL=http://localhost:PORTA_API npm test` para cada API. Esperado: 51 testes por cópia.
6. Faça login nos dois fronts com a conta cliente da seed. Crie os chamados descritos acima, aguarde a triagem e envie um TXT em A. Confira a lista de B, os arquivos de uploads de cada cópia e o download em A.
7. Para validar o hook em uma cópia descartável limpa, crie e stage um arquivo em `api/src/services/` com `export const total: number = 'muitos'`, tente um commit e confira o bloqueio G1 sem alteração de HEAD. Retire esse arquivo e repita com uma função que contenha variável local não usada; espere G2. Remova os arquivos e retire-os do índice ao terminar.
8. Execute `npm run down` em B; a saúde de A deve continuar HTTP 200. Suba B novamente e confira os dados e a seed. Pare cada cópia pelo próprio comando quando terminar.

Os testes de contrato e do navegador usaram a implementação `ad9d48e`. O ajuste `771965b` alterou apenas o detector G9 e adicionou seus testes; os gates e o kit oficial foram executados novamente sobre esse ajuste. A revisão final posterior altera apenas documentação.

## Limites da validação

Execução comprovada em Linux por WSL 2. Não foi executada em macOS nesta sessão. Integrações reais de IA, deploy e CI não fazem parte deste desafio. Este registro comprova validação local; não indica publicação no GitHub ou envio na plataforma.
