# Balcão: guia para agentes

- Preserve rotas, status, corpos, códigos de erro e comportamento do front.
- Linux/macOS: Node.js 22+, Docker com Compose v2 e Git. Windows: Ubuntu/WSL.
- Subir: `npm run up`. Instala dependências, migrations, seed e hook automaticamente.
- Parar somente esta cópia: `npm run down`. Preserva banco e anexos.
- Todos os controles: `npm run gates`. Tipo e lint: `npm run gates:quick`.
- Cada pasta/worktree tem projeto Docker, portas, banco, anexos e worker próprios.
- Leia os endereços impressos na subida ou em `.local/state.json`.
- IA fake por padrão; não precisa de chave.

## Seed
| Papel | E-mail | Senha local |
|---|---|---|
| Admin | admin@balcao.dev | Admin@123 |
| Atendente | agente@balcao.dev | Agente@123 |
| Cliente | cliente@balcao.dev | Cliente@123 |

## Camadas e controles
- `api/src/http/` usa serviços/domínio; nunca Prisma nem repositories.
- `api/src/services/` não importa HTTP, Express ou Multer, nem somente tipos.
- Somente `api/src/integrations/` importa o SDK OpenAI.
- Ambiente de src fica em `api/src/config/` e `web/src/config/`.
- Front possui seus DTOs: não importe arquivos de `api/` em `web/`.
- Evite ciclos, any explícito, código/dependências sem uso e supressões.
- Endereços locais fixos só na configuração (G11); sem supressões (G12).
- Unitários ficam ao lado do código: `api/src/**/*.test.ts`.
- Não altere `blackbox/` nem `kit-gates/` para fazer a solução passar.
- Não encerre processos de outras cópias nem apague volumes para repetir a seed.
- Nunca versione `.env`, `.local/` ou `node_modules/`.

## Detalhes
- [Execução, gates e decisões](README.md).
- [Contrato original](BASELINE.md).
- [Operação e arquitetura](docs/harness.md).
- [Incidentes e correções](docs/incidentes.md).
- [Validação reproduzível](docs/validacao.md).
