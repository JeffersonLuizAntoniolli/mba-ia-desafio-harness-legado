# Operação e arquitetura

## Isolamento e ciclo de vida

`scripts/env.mjs` deriva o nome do projeto Compose do SHA-256 do caminho real da cópia. Não há nome de container fixo. O Docker reserva atomicamente portas livres de loopback; o script consulta as portas depois da subida. Cada projeto tem rede, volume Postgres e processos API, worker e Vite separados. Anexos são montados da pasta `.local/uploads` daquela worktree.

O navegador usa URLs relativas `/api`; o proxy Vite resolve o serviço `api` na rede exclusiva daquela cópia. Login, upload e download usam a mesma configuração. Evita-se guardar a porta de outra cópia no bundle. Fora do Compose, a configuração mantém o padrão original para execução manual.

O Postgres precisa estar saudável antes das migrations. O init-db só termina após migrations e seed; API e worker dependem disso, e o front depende do healthcheck da API. A subida espera os serviços saudáveis. Uma segunda subida executa novamente a inicialização de dados sem duplicar usuários, chamados ou respostas.

A seed usa upsert de usuários por e-mail e identificadores estáveis para os três chamados de demonstração. Updates vazios preservam alterações de atendimento e senhas já existentes. Em banco novo, contas, senhas e conteúdo são os originais.

`down` usa exclusivamente o nome de projeto derivado desta pasta, remove containers e rede e preserva volume/anexos. Não usa kill por porta, prune nem down de outro projeto. Um lock local impede duas operações simultâneas na mesma pasta. Após interrupção abrupta, confirme que não há outra subida/descida ativa antes de remover `.local/operation.lock`.

## Dependências e hooks

Na primeira subida, `npm ci` instala os três lockfiles (raiz, API, web). Nas seguintes, o hash do lockfile evita reinstalação desnecessária; não se usa npm install automaticamente. O Dockerfile também instala pelos lockfiles. O hook relativo `.githooks/pre-commit` é instalado na configuração local do Git, funciona em worktrees e executa G1 e G2 antes de qualquer commit. A identidade Git não é configurada pelo harness.

## Refatoração

- HTTP só adapta entrada/saída; `services/container.ts` monta os serviços com repositórios fora da camada HTTP.
- Health e agregações passam por monitor-service e monitor-repository.
- A sugestão usa suggestion-service e o cliente central de IA; o modo fake preserva o texto original.
- ApplicationError pertence ao domínio. O middleware mantém status, código e mensagem do contrato.
- Upload recebe usuário e DTO do arquivo, sem conhecer Request ou Multer.
- O formatador de referência saiu do serviço para domínio, quebrando o ciclo com notification-service.
- Tipos de retorno concretos substituíram any; doubles dos testes também foram tipados.
- DTOs do front são locais. Dependências lodash/axios, SLA morto e exports sem consumidores foram removidos.

## Gates

TypeScript confere os projetos com o caminho de configuração correto. ESLint não exclui arquivos src e não permite any explícito, variáveis/imports sem uso ou warnings. Vitest executa todos os unitários sem banco.

O analisador usa AST e resolução de módulos do TypeScript: imports, reexports, import equals, require literal, import dinâmico literal e import types são arestas, inclusive `import type`. Assim, aliases do tsconfig também seguem o arquivo resolvido. G9 percorre as arestas de src, incluindo testes e tipos. G5 verifica acesso normal, por colchetes e desestruturação de env. G11 encontra endereços locais literais fora de config. G12 verifica comentários de supressão. Knip usa entradas reais da API/worker, seed, testes e front, varre os projetos completos e verifica exports das entradas; nenhum arquivo novo de src é uma entrada automática fora do padrão de testes.

O orquestrador continua após falhas, agrega as violações e termina com código não zero. Erros de ferramenta também reprovam, com o arquivo de configuração correspondente. Os exemplos versionados ficam fora das pastas de código e são aplicados somente durante o teste. Não se usa uma lista de nomes do kit como regra.
