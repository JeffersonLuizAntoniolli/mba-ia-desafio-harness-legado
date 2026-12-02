# Balcão — harness para trabalhar no legado com agentes

O Balcão continua sendo a central de chamados original. Esta entrega automatiza o ambiente local e protege o contrato com gates, isolamento entre cópias e documentação verificável. O Codex foi usado para investigar, implementar e testar; as evidências de erros e correções estão no [registro de incidentes](docs/incidentes.md).

## Como rodar

Pré-requisitos: Linux ou macOS (no Windows, Ubuntu no WSL), Git, Node.js 22 ou superior com npm e Docker com Compose v2. O Docker precisa estar iniciado; habilite a integração com a distribuição no WSL.

A partir da raiz de um clone limpo:

```bash
npm run up
npm run gates
npm run down
```

Não precisa copiar `.env`, instalar dependências manualmente, executar migrations nem abrir três terminais. `up` instala pelos lockfiles, instala o hook Git, constrói as imagens, aguarda o banco, aplica migrations/seed e sobe API, worker e front. Informa URLs da API e do front, conexão do banco, volume e pasta de anexos. As mesmas informações ficam em `.local/state.json`. Abra a URL do front impressa pelo comando.

A IA fica em modo fake, sem chave nem chamada a serviço externo. Uma segunda execução de `npm run up`, sem derrubar, deve concluir sem duplicar a seed. `down` para somente a cópia atual; os dados são preservados. Consulte [operação](docs/harness.md) para diagnóstico e recuperação de uma execução interrompida.

Para outra cópia, a partir da primeira (com as alterações commitadas):

```bash
git worktree add -b teste-copia-b ../balcao-b
cd ../balcao-b
npm run up
```

Cada pasta recebe portas livres, Postgres/volume, anexos e worker exclusivos. O front usa `/api` via proxy para a API da mesma rede Compose. Pare cada cópia com `npm run down` em sua própria pasta.

## Contas da seed

| Papel | E-mail | Senha local |
|---|---|---|
| Admin | admin@balcao.dev | Admin@123 |
| Atendente | agente@balcao.dev | Agente@123 |
| Cliente | cliente@balcao.dev | Cliente@123 |

## Gates

`npm run gates` executa todas as verificações, mesmo se houver falha. A lista final tem uma linha por violação, ID, arquivo e detalhe; dependências sem uso incluem o nome do pacote. Qualquer falha retorna código diferente de zero.

| ID | Regra | Ferramenta |
|---|---|---|
| G1 | Tipos da API e do front | TypeScript |
| G2 | Lint sem erros/warnings; sem any ou variável/import sem uso | ESLint + typescript-eslint |
| G3 | Todos os unitários da API passando | Vitest |
| G4 | HTTP não importa Prisma/repositórios | AST e resolução TypeScript |
| G5 | Ambiente em src somente em config | AST TypeScript |
| G6 | Serviços não importam Express, Multer ou HTTP, incluindo tipos | AST e resolução TypeScript |
| G7 | OpenAI somente em integrations | AST TypeScript |
| G8 | Web não importa API, incluindo tipos | Resolução TypeScript |
| G9 | Nenhum ciclo de imports em src, incluindo tipos | Grafo de módulos |
| G10 | Nenhum arquivo, export, tipo exportado ou dependência sem uso | Knip |
| G11 | Sem endereço localhost/127.0.0.1 com porta fixa ou /tmp/balcao em src fora de config | AST TypeScript |
| G12 | Sem comentários para desativar lint ou tipos em src | Scanner TypeScript |

G11 protege o isolamento: o legado tinha endereços e pasta de upload fixos espalhados. G12 protege os próprios gates: a documentação antiga recomendava escapar de problemas de tipos. As regras valem para todos os arquivos de src, inclusive os testes, com a exceção explícita de config para ambiente/endereços. Não há exclusões por nome de violação.

Exemplos versionados das duas regras próprias e execução (aplica cada arquivo, exige falha com ID e caminho e remove o exemplo):

```bash
node scripts/test-own-rules.mjs
node --test scripts/architecture.test.mjs
```

O segundo comando verifica também os casos de ciclos sobrepostos, autoimport e grafo sem ciclo. Os exemplos das regras próprias são `harness-examples/G11.ts.modelo` e `harness-examples/G12.ts.modelo`. Também é possível copiar um deles para `api/src/services/exemplo.ts`, executar `npm run gates` e removê-lo ao terminar. Não versione o exemplo aplicado dentro de src.

Kit oficial, com Git limpo e após `up`:

```bash
bash kit-gates/verificar.sh . "npm run gates"
```

O hook `.githooks/pre-commit`, ativado por `up` sem passo extra, chama `node scripts/gates.mjs --quick`: G1 e G2. O comando completo permanece obrigatório antes de considerar uma alteração validada. Tipos e lint podem ser executados com `npm run gates:quick`.

## Decisões

- Projeto Compose por hash do caminho real, portas reservadas pelo Docker e dados por cópia evitam colisões e encerramento de processos alheios.
- Healthchecks e init-db ordenam prontidão, migrations e seed. Upserts tornam a seed repetível sem limpar dados existentes.
- Rotas passaram a usar serviços; composição e consultas ficaram fora de HTTP. DTO de upload e erro de domínio retiram dependências de Express/Multer/HTTP dos serviços.
- Configuração central reúne ambiente e endereços. O cliente OpenAI está somente em integrations; o fake mantém seu comportamento.
- O ciclo de notificações foi quebrado com um formatador no domínio. DTOs do front são locais. Código morto e pacotes sem uso foram removidos.
- `AGENTS.md` virou índice curto; `CLAUDE.md` apenas aponta para ele. Comandos inexistentes, caminhos falsos, kill por porta, portas imutáveis e recomendações de any foram retirados.

Detalhes em [docs/harness.md](docs/harness.md). Não foram adicionados recursos de produto, CI nem deploy. `blackbox/` e `kit-gates/` permanecem os originais.

## Validação e incidentes

- [Baseline original](BASELINE.md): 33 unitários e 51 testes caixa-preta, além dos problemas reproduzidos.
- [Registro de incidentes reais](docs/incidentes.md): erros do agente, prevenção e commits.
- [Validação final](docs/validacao.md): duas cópias, gates, kit, hook, front e isolamento.

Para rodar a suíte oficial contra qualquer cópia, depois de sua subida:

```bash
git clone https://github.com/devfullcycle/mba-ia-desafio-harness-legado.git ../balcao-base-oficial
cd ../balcao-base-oficial/blackbox
npm ci
API_URL=http://localhost:PORTA_API npm test
```

Substitua `PORTA_API` pela porta informada na subida da cópia que será testada. Repita com a porta da outra cópia. A suíte precisa da API e do worker em execução. Os testes de integração originais permanecem em `api/test/integration/`, mas não fazem parte dos gates nem dos critérios deste desafio.
