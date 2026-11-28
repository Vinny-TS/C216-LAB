# Ritmo — Projeto Final C216

Sistema para organizar um catálogo de músicas e montar playlists para estudo, treino ou lazer. O usuário cadastra faixas com seus metadados, seleciona músicas, altera a sequência e acompanha a duração total de cada playlist.

## Funcionalidades e regras

- CRUD completo de músicas pela interface: título, artista, álbum, gênero, ano e duração em segundos.
- Busca por título, artista, álbum ou gênero e filtro por gênero.
- CRUD de playlists com nome e descrição.
- Adição e remoção de faixas, reordenação com os botões Subir/Descer e duração total calculada pela API.
- Contadores de músicas, artistas, playlists e duração do catálogo.
- Mensagens de carregamento, sucesso, validação e falha de comunicação.

A combinação **título + artista + álbum** identifica uma música; a comparação ignora maiúsculas/minúsculas e os campos são salvos sem espaços externos. Álbuns diferentes permitem versões diferentes da mesma faixa. A duração deve ser um inteiro entre 1 e 86400 segundos; o ano, entre 1877 e 2100. A interface mostra duração em minutos:segundos, inclusive totais acima de 60 minutos.

Uma playlist aceita até 500 músicas, sem repetição. A reordenação deve conter exatamente todas as faixas atuais, uma vez cada. Remover uma faixa reorganiza as posições. Alterar a duração de uma música atualiza os totais das playlists. A API protege alterações simultâneas com transações e bloqueio da playlist no PostgreSQL.

Uma música presente em qualquer playlist não pode ser excluída: a API retorna 409 e orienta removê-la das playlists primeiro. Excluir uma playlist remove suas associações, preservando as músicas do catálogo.

O escopo é organização de metadados e playlists. Não inclui streaming, upload de áudio, integração com Spotify ou autenticação. O banco começa vazio; o cadastro é feito pela interface.

## Arquitetura e tecnologias

Python 3.11+, FastAPI, Poetry, Ruff, SQLAlchemy, Alembic e PostgreSQL 16. Frontend React em JavaScript, Vite, Tailwind CSS e Biome. Testes com Pytest, Vitest, Testing Library e Playwright. Docker Compose integra frontend, backend e banco; Nginx serve o build do React.

```text
Navegador → React → HTTP/FastAPI → serviços → repositórios → PostgreSQL
                       schemas                    models       ↑
                                                            Alembic
```

```text
backend/app/api/routes/    Endpoints de músicas, playlists e saúde
backend/app/services/      Identidade, exclusão, ordem e composição de playlists
backend/app/repositories/  Consultas, transações e bloqueios
backend/app/schemas/       Contratos e validação Pydantic
backend/app/models/        Song, Playlist e PlaylistTrack
backend/alembic/versions/  Migrações versionadas
backend/tests/             Regras de negócio e integração HTTP
frontend/src/components/  Formulário, catálogo e painel de playlists
frontend/src/services/    Cliente HTTP e paginação do catálogo
frontend/tests/           Componentes, integração e E2E real
.github/workflows/        CI de backend e frontend/E2E
docs/                     Requisitos, validação e banco
```

## Executar com Docker

Pré-requisitos: Git, Docker Engine/Desktop iniciado e Docker Compose v2 com suporte a `--wait`. GNU Make é necessário para os atalhos; Python e Node locais são necessários apenas para desenvolvimento e testes fora dos contêineres.

Na raiz do projeto, em PowerShell:

```powershell
Copy-Item .env.example .env
docker compose up -d --build --wait
docker compose ps
```

No Linux/macOS, use `cp .env.example .env`. O Compose também funciona sem `.env`, com os valores locais padrão.

- Interface: http://localhost:5174
- Swagger: http://localhost:8001/docs
- Prontidão do banco e das três tabelas: http://localhost:8001/health/ready
- PostgreSQL: `localhost:5433`

O projeto Compose chama-se `ritmo`, com volume persistente `ritmo_postgres_data`. A inicialização espera o PostgreSQL, executa `alembic upgrade head`, inicia a API e libera o frontend quando a API estiver pronta.

```bash
make up       # compila, inicia e espera os serviços ficarem saudáveis
make logs     # últimos logs
make migrate  # aplica migrações pendentes
make down     # encerra sem apagar os dados
```

`docker compose down -v` remove o volume e os dados. Para uma reinicialização normal, use `make down` e `make up`.

## Variáveis de ambiente

O `.env` é ignorado pelo Git; `.env.example` contém somente valores locais de desenvolvimento.

| Variável | Padrão | Uso |
|---|---|---|
| POSTGRES_USER | ritmo | Usuário do banco |
| POSTGRES_PASSWORD | ritmo_local | Senha local |
| POSTGRES_DB | ritmo | Banco |
| POSTGRES_PORT | 5433 | Porta do PostgreSQL no computador |
| API_PORT | 8001 | Porta da API no computador |
| FRONTEND_PORT | 5174 | Porta da interface no computador |
| VITE_API_URL | http://localhost:8001 | URL da API acessível pelo navegador |
| CORS_ORIGINS | http://localhost:5174,http://127.0.0.1:5174 | Origens permitidas, separadas por vírgula |
| DATABASE_URL | Montada pelo Compose | Conexão SQLAlchemy/PostgreSQL da API |

Ao mudar portas, ajuste `VITE_API_URL` e `CORS_ORIGINS`. A URL da API é incorporada ao build do frontend: execute `make up` após alterá-la. Caracteres reservados nas credenciais precisam de codificação de URL. Alterar usuário/senha no `.env` não muda automaticamente as credenciais de um volume PostgreSQL já inicializado.

CORS permite os métodos GET, POST, PUT, PATCH e DELETE. Para usar Vite local em `http://localhost:5173`, inclua essa origem em `CORS_ORIGINS` e recrie o backend com `docker compose up -d backend`.

## Desenvolvimento e validação

Pré-requisitos adicionais: Python 3.11+, Poetry 2.5.2, Node.js 22, npm e GNU Make. O CI usa Python 3.11 e Node 22.

```bash
python -m pip install poetry==2.5.2
cd backend
poetry install --no-root
cd ../frontend
npm ci
npx playwright install chromium
cd ..
make check
make e2e
```

No Linux do CI, use `npx playwright install --with-deps chromium`. Nesta cópia local, o Poetry também está disponível na `.venv` da raiz; no PowerShell:

```powershell
$env:Path = (Join-Path (Get-Location) '.venv\Scripts') + ';' + $env:Path
make check NPM=npm.cmd
make e2e NPM=npm.cmd
```

A `.venv` é gerada, não acompanha um clone novo. Para desenvolvimento com recarga automática, execute `npm run dev` em `frontend` com a API iniciada e o CORS configurado.

| Comando | O que verifica |
|---|---|
| make lint | Ruff e Biome, incluindo formatação |
| make test | Pytest, Vitest e Testing Library |
| make build | Build de produção do React |
| make check | Lint, formatação, testes e build |
| make e2e | Docker + Playwright com frontend, API e PostgreSQL reais |
| make format | Aplica Ruff e Biome |

Pytest usa mocks para regras isoladas e SQLite em memória com chaves estrangeiras habilitadas para endpoints. O E2E usa **PostgreSQL real**, sem interceptar HTTP: verifica CRUD, playlists, duração, ordem, recarga e conflitos de concorrência. Os registros de teste recebem identificadores únicos e são removidos ao finalizar.

`E2E_BASE_URL` e `E2E_API_URL` no terminal permitem alterar o destino dos testes; os padrões são `http://localhost:5174` e `http://localhost:8001`. Não são lidos do `.env` pelo Playwright.

## Banco e migrações

O domínio atual usa `songs`, `playlists` e `playlist_tracks`. A tabela de associação tem chave composta para impedir repetição, posição positiva e índice único de posição por playlist. A exclusão da música é restringida por chave estrangeira; a exclusão da playlist remove as associações.

A revisão `f4a5b6c7d8e9` introduz o domínio musical. As três revisões anteriores foram preservadas para compatibilidade com bancos já existentes. As tabelas anteriores são movidas para o schema `legacy`, sem apagar dados ou convertê-los em músicas. Não há endpoints ou telas do domínio anterior. O Alembic acompanha o schema público; `legacy` fica somente como arquivo histórico.

```bash
docker compose exec -T backend alembic current
docker compose exec -T backend alembic check
make migrate
```

Veja [manutenção e migração do banco](docs/postgresql-sqlalchemy-migrations.md), inclusive orientações para uma instalação anterior.

## API principal

| Método | Caminho | Comportamento |
|---|---|---|
| GET/POST | /songs | Listar/cadastrar músicas |
| GET/PUT/DELETE | /songs/{id} | Consultar/substituir/excluir música |
| GET/POST | /playlists | Listar/criar playlists |
| GET/PUT/DELETE | /playlists/{id} | Consultar/editar/excluir playlist |
| POST | /playlists/{id}/tracks | Adicionar faixa com `song_id` |
| DELETE | /playlists/{id}/tracks/{song_id} | Remover faixa e recalcular posições |
| PUT | /playlists/{id}/order | Reordenar com `song_ids` |
| GET | /health/ready | Conferir banco e tabelas |

`GET /songs` aceita `q`, `limit` de 1 a 100 e `offset`. O frontend percorre todas as páginas do catálogo e filtra os dados carregados. PUT exige os campos completos de música; o formulário os envia. Recursos ausentes retornam 404, entradas/ordens inválidas 422 e conflitos de negócio 409.

## CI e entrega

Os workflows executam em push para `projeto-final`/`main` e em PR para `main`. Backend: Poetry lock, Ruff e Pytest. Frontend: Biome, Vitest, build e Playwright com Docker/PostgreSQL, com logs e relatório no CI.

A entrega utiliza a branch `projeto-final`, com commits separados por backend, frontend, testes, infraestrutura, CI e documentação. O PR para `main` permanece aberto para avaliação. Consulte a aba Checks para os resultados da versão publicada.

**Vídeo demonstrativo: pendente de gravação e publicação pelo aluno.** Inclua aqui o link acessível e envie os links de repositório, PR e vídeo no Teams até **28/11/2026**.

Confira a [análise do PDF](docs/analise-requisitos.md) e as [evidências de validação](docs/validacao.md).
