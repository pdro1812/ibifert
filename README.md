# Ibiferti

O Ibiferti é uma aplicação web que gera recomendações de calagem e adubação para culturas de grãos a partir de análises de solo no Rio Grande do Sul e em Santa Catarina. Os motores de cálculo se baseiam no *Manual de Calagem e Adubação para os Estados do Rio Grande do Sul e de Santa Catarina* (2016). [Referência de calagem](docs/ref-calagem.md) · [Referência de adubação](docs/ref-adubacao.md)

- A calculadora pública permite simular calagem, adubação ou os dois cálculos juntos e exportar o resultado em PDF.
- Com uma conta de produtor, é possível cadastrar propriedades e talhões, lançar análises em lote e salvar, consultar ou editar análises no histórico.
- O Monitoramento Regional apresenta dados agregados de calagem. O painel administrativo reúne indicadores, análises, usuários e feedbacks.

## Rodar localmente

Use Git, Docker e Docker Compose v2. Node.js 24 e npm são necessários no computador se você quiser rodar os comandos de desenvolvimento e teste fora dos contêineres.

```bash
git clone https://github.com/pdro1812/ibifert.git
cd ibifert
test -f .env || cp .env.example .env
```

Preencha `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` e `JWT_SECRET` no `.env` da raiz antes de subir os serviços. O Compose monta a `DATABASE_URL` do backend a partir das variáveis do PostgreSQL. Use valores próprios para o ambiente local e mantenha o `.env` fora do Git. [Modelo de configuração](.env.example)

```bash
docker compose up -d --build
docker compose exec db sh -c 'pg_isready -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

Quando o PostgreSQL aceitar conexões, confira o plano de migração e inicialize o banco local. Repita a verificação ao receber novas migrações. Para um banco que já existia antes do migrador, consulte o roteiro de adoção antes de aplicar. [Guia de migrações](docs/migracoes-banco.md)

```bash
docker compose exec backend npm run db:migrar:verificar
docker compose exec backend npm run db:migrar
```

| Serviço | Endereço local |
| --- | --- |
| Frontend | `http://localhost:5173` |
| Backend | `http://localhost:3000` (rotas da API sob `/api`) |
| PostgreSQL | `localhost:5433` no computador, `db:5432` entre contêineres |

Abra o frontend para acessar a calculadora. Para conferir se o backend está respondendo, rode `curl -fsS http://localhost:3000/`. Use `docker compose logs -f backend` para acompanhar o backend e `docker compose down` para parar os serviços. O banco fica no volume `pgdata`.

## Estrutura do projeto

| Caminho | Responsabilidade |
| --- | --- |
| [`frontend/`](frontend/) | Interface em React e TypeScript, com Vite e Tailwind. Reúne formulários, navegação, histórico e geração de PDFs. |
| [`backend/`](backend/) | API em Express e TypeScript. Valida entradas com Zod, executa os motores agronômicos e persiste dados no PostgreSQL via Drizzle. |
| [`backend/drizzle/`](backend/drizzle/) | Migrações SQL versionadas e metadados do schema. |
| [`docs/`](docs/) | Referências de cálculo, fluxos de produto, arquitetura e operação. |
| [`.github/workflows/main.yml`](.github/workflows/main.yml) | Testes automatizados e publicação de imagens de contêiner. |

No ambiente local, o Vite encaminha `/api` ao backend pela rede do Compose. Em produção, o Nginx serve o build do frontend e encaminha `/api` ao mesmo serviço. [Mapa da aplicação e das rotas](docs/mapa-aplicacao.md)

## Desenvolvimento e testes

Para rodar as verificações no computador, instale as dependências de cada pacote a partir da raiz do projeto.

```bash
npm --prefix backend ci
npm --prefix frontend ci
```

| Verificação | Comando na raiz do projeto |
| --- | --- |
| Compilação do backend | `npm --prefix backend run build` |
| Testes do backend | `npm --prefix backend test` |
| Lint do frontend | `npm --prefix frontend run lint` |
| Testes unitários do frontend | `npm --prefix frontend test` |
| Build do frontend | `npm --prefix frontend run build` |

Os testes de rotas e migrações do backend usam um banco em memória com PGlite. Para os testes de ponta a ponta, o Playwright inicia o Vite na porta `4321`.

```bash
cd frontend
npx playwright install chromium
npm run test:e2e
```

Abra um PR para `main` com a descrição da mudança e as verificações executadas. Para mudar o schema, edite `backend/src/database/schema.ts`, rode `npm --prefix backend run db:generate` e revise o SQL gerado antes de incluí-lo no PR. Ao mudar regras de cálculo, atualize a referência correspondente e rode os testes do motor. [Schema do banco](backend/src/database/schema.ts) · [Fluxo de migrações](docs/migracoes-banco.md)

## CI e produção

O GitHub Actions roda o build e os testes do backend, os testes unitários do frontend e a suíte Playwright em PRs para `main`. Quando as verificações passam em um push para `main`, o workflow publica as imagens no Docker Hub com a tag `latest` e com o SHA do commit. [Workflow](.github/workflows/main.yml)

A atualização no servidor usa o Compose de produção para baixar as imagens e recriar os serviços. O backend aplica as migrações pendentes na inicialização, depois que o PostgreSQL fica pronto. O Nginx serve o frontend por HTTPS e o Certbot renova os certificados. Consulte o roteiro de backup e de verificação do plano de migração antes de atualizar um banco existente. [Compose de produção](docker-compose.prod.yml) · [Roteiro de migração](docs/migracoes-banco.md)

## Documentação

| Tema | Referência |
| --- | --- |
| Arquitetura e histórico da auditoria | [Visão geral](docs/00-visao-geral.md) · [Mapa da aplicação](docs/mapa-aplicacao.md) |
| Calagem e adubação | [Motor de calagem](docs/ref-calagem.md) · [Motor de adubação](docs/ref-adubacao.md) |
| Autenticação, cadastros, histórico e administração | [Referência da plataforma](docs/ref-plataforma.md) |
| Jornada do usuário e navegação | [Fluxos do frontend](docs/06-frontend-fluxos.md) |
| Banco e deploy | [Migrações e operação](docs/migracoes-banco.md) |

