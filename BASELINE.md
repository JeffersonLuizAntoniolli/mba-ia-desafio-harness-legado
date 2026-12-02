# Linha de base antes da refatoração

Base: e515681c6173ac8e22b46f5ca3cadf052adc2c71.
Ambiente: Ubuntu no WSL 2, Node 22.23.5 e Docker Desktop.

- `npm ci` em api, web e blackbox respeitou os lockfiles.
- `docker compose up -d` original falhou: 5432 já ocupada por outro desafio.
- Para medir o contrato, um override temporário fora do repositório publicou o banco em 5549. Nenhum outro projeto foi parado.
- A primeira migration foi tentada antes do banco aceitar conexões e falhou com P1001. Repetida após prontidão, aplicou as quatro migrations.
- A seed funcionou uma vez; a segunda execução falhou com P2002 (email único).
- API, worker separado e Vite foram iniciados pelos scripts originais.
- Unitários: 33/33. Caixa-preta oficial sem alterações: 51/51.
- Os gates escritos antes da refatoração detectaram acesso a banco em HTTP, dependência de Express/HTTP em serviços, ambiente espalhado, SDK fora de integrations, import de tipos da API no front, ciclo entre serviços e código/dependências sem uso.

Os controles G11 (endereços locais fixos fora da configuração) e G12 (supressões de checagens) protegem problemas observados neste código e a confiabilidade do harness.
