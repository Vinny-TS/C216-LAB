# Banco de dados do Ritmo

## Modelo atual

- `songs`: título, artista, álbum, gênero, ano e duração em segundos. Índice único em `lower(title), lower(artist), lower(album)`.
- `playlists`: nome e descrição.
- `playlist_tracks`: associação com chave primária `(playlist_id, song_id)`, posição positiva e unicidade de `(playlist_id, position)`.

A FK para músicas usa RESTRICT. A FK para playlists usa CASCADE. O serviço só permite excluir músicas sem vínculos; excluir playlists preserva as músicas. A duração é derivada das músicas associadas em cada consulta, evitando um total armazenado desatualizado.

## Migrações e preservação

As revisões `c1a2b3d4e5f6`, `d2e3f4a5b6c7` e `e3f4a5b6c7d8` documentam o banco anterior. A revisão `f4a5b6c7d8e9` move as tabelas anteriores para `legacy` e cria o domínio musical no schema público. Em um banco novo, a cadeia inteira é aplicada e o arquivo histórico começa vazio.

Não altere revisões antigas já aplicadas. Os modelos atuais e o autogenerate representam apenas o schema público. O schema `legacy` não é consultado pela aplicação. A migração utiliza recursos de PostgreSQL; os testes HTTP com SQLite criam o schema atual pelo metadata e não executam essa migração.

```bash
docker compose exec -T backend alembic current
docker compose exec -T backend alembic check
make migrate
```

O resultado esperado é `f4a5b6c7d8e9 (head)` e `No new upgrade operations detected.`

Para uma mudança futura, altere os models, gere e revise uma nova migração, teste-a em banco descartável e só então aplique-a no banco utilizado:

```bash
cd backend
poetry run alembic revision --autogenerate -m "descricao_da_mudanca"
poetry run alembic upgrade head
```

Fora do Docker, configure `DATABASE_URL` para o banco pretendido. O padrão local usa `ritmo:ritmo_local` em `localhost:5433/ritmo`.

## Instalação anterior

A stack atual chama-se `ritmo` e cria `ritmo_postgres_data`. Uma stack anterior chamada `biblioteca-viva` pode ocupar as mesmas portas. Encerre-a antes de iniciar o Ritmo, preservando seu volume:

```bash
docker compose -p biblioteca-viva down
docker compose up -d --build --wait
```

O volume `biblioteca-viva_postgres_data` não é apagado nem adotado automaticamente. Nesta revisão local, a migração foi exercitada nesse banco antes da mudança de nome; oito registros antigos foram confirmados em `legacy.books`. O Ritmo passou depois a utilizar um volume novo e independente.

Para migrar outra instalação existente, faça backup e aponte a API/Alembic para o banco existente com suas credenciais reais; execute `alembic upgrade head`. Não basta trocar o nome/usuário do banco no `.env` de um volume inicializado. Não use `down -v` para atualizar a aplicação.

## Concorrência e ordenação

As operações de adicionar, remover, reordenar e excluir obtêm `SELECT ... FOR UPDATE` sobre a playlist. A lista de associações é reconstruída na mesma transação para não colidir temporariamente no índice único de posição. O bloqueio serializa alterações na mesma playlist; índices e FKs também protegem contra duplicação e exclusão concorrente.

O teste Playwright de concorrência envia duas adições simultâneas da mesma faixa. O resultado esperado é uma resposta 201, outra 409 e apenas uma associação persistida. SQLite não comprova bloqueios de PostgreSQL; por isso esse cenário usa a stack Docker real.

## Inspeção manual

Com as credenciais locais padrão:

```bash
docker compose exec -T db psql -U ritmo -d ritmo -c "SELECT id, title, artist, duration_seconds FROM songs ORDER BY id;"
docker compose exec -T db psql -U ritmo -d ritmo -c "SELECT playlist_id, song_id, position FROM playlist_tracks ORDER BY playlist_id, position;"
```

`alembic downgrade` é uma reversão de schema, não um backup. O downgrade da revisão musical remove as três tabelas musicais e seus dados e restaura o domínio anterior; não é necessário para operação normal ou demonstração.
