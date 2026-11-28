# Conferência do Projeto Final C216

Fonte: **Projeto Final - C216 L1.pdf**, quatro páginas, semestre 2026.2, entrega em 28/11/2026. Conferência realizada em 28/11/2026.

O PDF foi usado como especificação acadêmica. As orientações de publicação, vídeo e Teams são requisitos da entrega; não são ações automaticamente executadas pela leitura do documento.

## Mudança de escopo

O escopo anterior ainda era uma biblioteca de livros. O projeto agora é **Ritmo**, um catálogo musical com composição de playlists. Foram substituídos rotas, modelos, schemas, serviços, repositórios, formulários, listagens e testes do domínio anterior.

A evolução funcional está na relação entre músicas e playlists: inclusão/remoção, sequência persistente, reordenação validada, cálculo da duração total, proibição de repetição, limite de 500 faixas, proteção de exclusão e coordenação de alterações concorrentes. Esses fluxos passam por interface, API e banco; excedem cadastro e listagem do laboratório.

## Requisitos obrigatórios

| Requisito do PDF | Implementação/evidência | Situação |
|---|---|---|
| Domínio próprio e fluxo completo (§1, §2.1) | Catálogo musical e playlists com ordem e duração | Implementado; originalidade e autoria serão avaliadas pelo professor |
| FastAPI, REST, validação e erros | `/songs`, `/playlists`, Pydantic, 404/409/422 | Implementado e testado |
| Separação de responsabilidades | `api/routes`, `services`, `repositories`, `schemas`, `models` | Implementado |
| PostgreSQL, SQLAlchemy, Alembic | Três tabelas atuais, migração musical versionada, Docker | Validado em banco existente e novo |
| React em JavaScript e consumo HTTP | Formulários de música/playlist, catálogo, seleção de faixas | Implementado |
| Carregamento, sucesso e erro | Estados da carga, formulários e operações de playlists | Implementado e testado |
| CRUD completo pela interface | Músicas e playlists | Validado no E2E |
| CORS | Origens por ambiente e métodos usados pela interface | Implementado; teste de preflight e origem desconhecida |
| Dockerfiles e Compose funcionais (§2.2) | Banco, API e Nginx; migração antes da API; healthchecks | Validado localmente |
| Variáveis e exemplo sem segredos reais | `.env.example`, configurações e `.gitignore` | Implementado |
| Makefile e comandos documentados | `up`, `down`, `migrate`, `check`, `e2e`, `format`, `logs` | Disponíveis |
| Pytest de negócio e endpoints (§2.3) | Conflitos, ordem, limite, CRUD, validações e saúde | Executado localmente |
| Vitest e Testing Library | Formulário, catálogo, fluxo de playlists e erros | Executado localmente |
| Playwright com persistência real | Fluxo de interface + PostgreSQL, recarga e concorrência | Executado localmente |
| GitHub Actions com testes/lint | `ci-backend.yml`, `ci-frontend.yml` | Consultar Checks do PR |
| PR projeto-final → main e Checks verdes | Depende de publicação no GitHub | Consultar PR no GitHub |
| Histórico progressivo (§2.4) | Histórico anterior preservado; commits separados por categoria | Revisar/registrar evolução real; não fabricar commits |
| README coerente | Objetivo, regras, stack, estrutura, ambiente, comandos, migração e testes | Reescrito |
| Vídeo real, 5–10 minutos (§3) | Demonstração de músicas e playlists | Gravação/link pendentes |
| Branch, links e Teams (§5) | Branch local `projeto-final` | Publicação na branch; envio ao Teams pendente |

## Lacunas corrigidas nesta revisão

- Troca efetiva do domínio de livros por músicas, com artista, álbum e duração em lugar dos campos do domínio anterior.
- Implementação de playlists ordenadas e regras próprias de composição; não apenas alteração de textos.
- Testes de negócio, endpoints, componentes e E2E adaptados ao novo fluxo.
- Migração que preserva os dados anteriores no schema `legacy` e deixa somente o domínio musical no schema público.
- Identidade da aplicação, configurações locais, documentação e roteiro compatíveis com o sistema atual.

## O que não é exigido

O §4 não exige autenticação JWT, deploy em nuvem, filas, cache, microsserviços extras, múltiplos PRs ou merge do PR final. O PDF também não exige reprodução ou hospedagem de áudio para um domínio musical. O escopo entregue é um organizador de catálogo e playlists.

## Pendências para a entrega acadêmica

1. O aluno deve revisar, compreender e demonstrar a implementação com sua própria narração.
2. Registrar e publicar o desenvolvimento real em `projeto-final`; não sintetizar histórico para aparentar evolução passada.
3. Abrir o PR para `main`, conferir os workflows aplicáveis e manter o PR aberto.
4. Gravar/publicar o vídeo e colocar seu link no README.
5. Enviar os links acessíveis no Teams até 28/11/2026.

Os testes locais não comprovam a execução do GitHub Actions nem substituem esses itens. O atendimento técnico não garante a nota: autoria, domínio e histórico também fazem parte dos critérios do PDF.
