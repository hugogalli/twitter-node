# Twitter Node API
Back-end estilo Twitter, minimalista, moderno e 100% dockerizado.
Autenticação com JWT, posts, comentários, likes, reposts, paginação e validação com Zod. Pronto para evoluir para produção.

![Node](https://img.shields.io/badge/Node-22.x-339933?logo=node.js&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-^4-000000?logo=fastify)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma)
![Postgres](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-Schema-2563EB)
![JWT](https://img.shields.io/badge/JWT-Auth-6C47FF)

## O que tem aqui
- Login, refresh e rotas protegidas com JWT
- Criar e listar posts com paginação
- Comentários com paginação no detalhe do post
- Like e Unlike idempotentes
- Repost e Unrepost idempotentes
- Contadores no feed: likes, comentários, reposts, além de likedByMe e repostedByMe
- Validação com Zod integrada ao Fastify
- Prisma + PostgreSQL com migrations versionadas
- Dev UX em Docker: um comando para subir tudo

## Stack
- Node 22 ESM
- Fastify
- Prisma ORM com PostgreSQL 16
- Zod para validação de entradas
- @fastify/jwt para autenticação
- Docker Compose para orquestração

---

## Rodando o projeto

### 1. Pré-requisitos
- Docker Engine e Docker Compose plugin instalados
- curl e jq para testar a API pelo terminal

### 2. Clone
```bash
git clone https://github.com/hugogalli/twitter-node.git
cd twitter-node
```

### 3. Crie o arquivo .env
Dica: use seu UID e GID reais com id -u e id -g.
Gere segredos fortes com openssl rand -base64 64.

```dotenv
UID=1000
GID=1000

POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=twitter
DATABASE_URL=postgresql://postgres:postgres@db:5432/twitter?schema=public

JWT_SECRET="COLE_AQUI_UM_BASE64_FORTE"
JWT_REFRESH_SECRET="COLE_AQUI_OUTRO_BASE64_FORTE"
```

### 4. Suba os serviços
```bash
docker compose up -d --build
```

Se a porta 5432 estiver ocupada no host, mapeie o Postgres para outra porta no docker-compose.yml por exemplo 5433:5432.
A aplicação conversa com o banco pela rede interna e não precisa expor a porta para funcionar entre containers.

### 5. Instale as dependências dentro do container
Como o código é montado via volume, garanta as dependências no caminho /app.
```bash
docker compose run --rm api npm ci
```

### 6. Aplique as migrations do Prisma
```bash
docker compose exec api npx prisma migrate deploy
```

### 7. Teste o healthcheck
```bash
curl -s http://localhost:3000/health
```

### 8. Prisma Studio opcional
```bash
docker compose exec api npx prisma studio --hostname 0.0.0.0 --port 5555
# abra http://localhost:5555
```

---

## Endpoints principais

### Auth
- POST /auth/register
- POST /auth/login
- POST /auth/refresh
- GET /auth/me

### Posts
- POST /posts
- GET /posts
- GET /posts/:postId

### Interações
- POST /posts/:postId/comments
- POST /posts/:postId/like
- DELETE /posts/:postId/like
- POST /posts/:postId/repost
- DELETE /posts/:postId/repost

---

## Exemplos de uso com curl

### Registrar usuário
```bash
curl -i -X POST "http://localhost:3000/auth/register"   -H "Content-Type: application/json"   -d '{"email":"alice@example.com","password":"secret123","name":"Alice"}'
```

### Login e capturar tokens
```bash
ACCESS=$(curl -s -X POST "http://localhost:3000/auth/login"   -H "Content-Type: application/json"   -d '{"email":"alice@example.com","password":"secret123"}' | jq -r .accessToken)

REFRESH=$(curl -s -X POST "http://localhost:3000/auth/login"   -H "Content-Type: application/json"   -d '{"email":"alice@example.com","password":"secret123"}' | jq -r .refreshToken)

echo "ACCESS: ${ACCESS:0:20}..."
```

### Rota protegida
```bash
curl -s "http://localhost:3000/auth/me"   -H "Authorization: Bearer $ACCESS" | jq
```

### Criar post
```bash
POST_ID=$(curl -s -X POST "http://localhost:3000/posts"   -H "Authorization: Bearer $ACCESS"   -H "Content-Type: application/json"   -d '{"content":"meu primeiro post"}' | jq -r .id)
echo "POST_ID: $POST_ID"
```

### Listar posts com paginação
```bash
curl -s "http://localhost:3000/posts?page=1&limit=10"   -H "Authorization: Bearer $ACCESS" | jq
```

### Detalhe do post com comentários paginados
```bash
curl -s "http://localhost:3000/posts/${POST_ID}?page=1&limit=10"   -H "Authorization: Bearer $ACCESS" | jq
```

### Comentar
```bash
curl -s -X POST "http://localhost:3000/posts/${POST_ID}/comments"   -H "Authorization: Bearer $ACCESS"   -H "Content-Type: application/json"   -d '{"content":"primeiro comentário"}' | jq
```

### Like e Unlike
```bash
curl -s -X POST "http://localhost:3000/posts/${POST_ID}/like"   -H "Authorization: Bearer $ACCESS" | jq

curl -s -X DELETE "http://localhost:3000/posts/${POST_ID}/like"   -H "Authorization: Bearer $ACCESS" | jq
```

### Repost e Unrepost
```bash
curl -s -X POST "http://localhost:3000/posts/${POST_ID}/repost"   -H "Authorization: Bearer $ACCESS" | jq

curl -s -X DELETE "http://localhost:3000/posts/${POST_ID}/repost"   -H "Authorization: Bearer $ACCESS" | jq
```

### Refresh do access token
```bash
NEW_ACCESS=$(curl -s -X POST "http://localhost:3000/auth/refresh"   -H "Content-Type: application/json"   -d "{"refreshToken":"$REFRESH"}" | jq -r .accessToken)
echo "NEW_ACCESS: ${NEW_ACCESS:0:20}..."
```

---

## Estrutura do projeto
```
prisma/
  schema.prisma
  migrations/
src/
  app.mjs
  server.mjs
  lib/
    prisma.mjs
  plugins/
    jwt.mjs
  routes/
    auth.mjs
    posts.mjs
    comments.mjs
  schemas/
    auth.mjs
    posts.mjs
Dockerfile
docker-compose.yml
```

## Decisões de design
- Fastify pela performance e DX
- Zod para validação declarativa e tipagem de request e response
- JWT com segredos distintos para access e refresh
- Idempotência em like e repost via chave única postId e userId no Prisma
- Paginação consistente no feed e nos comentários
- Docker para isolar e padronizar o ambiente

## Roadmap curto
- Controllers e services para desacoplar rotas
- Documentação via OpenAPI Swagger a partir dos schemas
- Middlewares de segurança com Helmet e Rate Limit
- Testes automatizados de integração com fastify.inject
- Pipeline CI com lint, testes e migrations

## Dicas
- Não versione o .env
- Troque JWT_SECRET e JWT_REFRESH_SECRET por valores fortes em produção
- Em produção, usar npx prisma migrate deploy no start
