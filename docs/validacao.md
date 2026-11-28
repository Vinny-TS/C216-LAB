# Validação local — Ritmo

Execução em **28/11/2026**, no diretório do Projeto Final, branch `projeto-final`. Resultados referentes ao domínio musical descrito no README.

## Resultados

| Verificação | Resultado |
|---|---|
| `make check NPM=npm.cmd` | Aprovado: Ruff, formatação, Biome, Pytest, Vitest e build |
| Pytest local | **29 testes aprovados**, Python 3.14.7 |
| `docker compose exec -T backend pytest` | **29 testes aprovados**, Linux/Python 3.11.18 |
| Vitest + Testing Library | **10 testes aprovados**, três arquivos |
| `make e2e NPM=npm.cmd` | **2 testes aprovados**, Chromium + API + PostgreSQL reais |
| Compose com volume novo | Banco, API e frontend saudáveis |
| Atualização do banco anterior | Migração musical aplicada; oito registros antigos confirmados em `legacy.books` |
| `alembic current` | `f4a5b6c7d8e9 (head)` |
| `alembic check` | Nenhuma operação de atualização pendente, no banco anterior migrado e no novo |
| `poetry check --lock` | Aprovado |
| `git diff --check` | Sem erros de whitespace |
| Inspeção visual da tela inicial | Desktop (1440 px) e celular (390 px), sem rolagem horizontal no celular |

## Cobertura funcional

- CRUD de músicas, pesquisa, paginação e identidade sem distinção de caixa.
- Validação de duração, ano, limites dos textos e campos inesperados.
- CRUD de playlists; músicas preservadas após excluir uma playlist.
- Adição e remoção de faixas; atualização das posições após remoção.
- Recusa de música repetida, limite de 500 faixas e ordem incompleta/duplicada.
- Duração recalculada após editar a música.
- Restrição de excluir uma música associada a playlist.
- Carregamento, erros de conexão, validação e erro de exclusão na interface.
- Persistência de catálogo, nome da playlist, ordem e duração após recarga.
- Duas adições simultâneas da mesma música no PostgreSQL: respostas 201/409 e uma única associação.
- Rotas do domínio anterior indisponíveis.

O E2E principal opera formulários e botões reais, sem interceptação de rede. A limpeza dos registros de teste usa a API em `finally`. O segundo E2E usa requisições concorrentes contra a API real para verificar a proteção do PostgreSQL.

## Ambientes e limites

Os testes HTTP do Pytest usam SQLite em memória, com chaves estrangeiras habilitadas; não comprovam as migrações nem bloqueios de PostgreSQL. Essas partes foram verificadas pela inicialização real do Compose, pelo Alembic e pelo E2E.

No Python 3.14 local, a dependência Starlette emite um aviso de depreciação do transporte `httpx` no TestClient; os testes passam. No contêiner Python 3.11 a suíte passou sem esse aviso. O Playwright local emite um aviso sobre `NO_COLOR`/`FORCE_COLOR`, sem falha de teste.

As migrações foram verificadas em dois cenários: banco anterior com dados e banco novo no volume `ritmo_postgres_data`. O volume anterior foi preservado. Não foi realizado downgrade no banco com dados.

## Reproduzir

Com as dependências instaladas conforme o README, na raiz, PowerShell:

```powershell
$env:Path = (Join-Path (Get-Location) '.venv\Scripts') + ';' + $env:Path
make check NPM=npm.cmd
make e2e NPM=npm.cmd
docker compose exec -T backend alembic current
docker compose exec -T backend alembic check
docker compose exec -T backend pytest
docker compose ps
```

Em outros ambientes com Poetry/npm no PATH, use `make check` e `make e2e` sem o ajuste específico do Windows.

## Etapas externas

A publicação utiliza commits separados por categoria na branch `projeto-final`. Consulte os Checks do PR para os resultados remotos da versão publicada. Vídeo e envio ao Teams permanecem a cargo do aluno.
