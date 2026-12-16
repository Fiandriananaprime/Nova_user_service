# NovaMarket User Service

![Node.js 22](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Fastify 5](https://img.shields.io/badge/Fastify-5-000000?logo=fastify&logoColor=white) ![Prisma 7](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)

Profile and customer-data service for NovaMarket. Built with Node.js, TypeScript, Fastify, Prisma, and PostgreSQL.

## Responsibilities

- User profile retrieval and updates.
- Buyer profile and preferences.
- Address creation, updates, deletion, and default-address selection.
- Privacy settings and consent management.
- Internal user creation/deletion and address lookup for trusted services.

Authentication credentials and sessions are owned by `nova-auth-service`. This service stores user-domain data and uses UUID identifiers rather than cross-service database relations.

## Main route groups

Route modules under `src/routes/` expose:

- `/account/profile`: read and update the current profile.
- `/account/privacy`: read/update privacy preferences.
- `/account/consents`: read/update consent records.
- Buyer routes: profile, addresses, and buyer preferences.
- `/internal/*`: service-to-service user and address operations.

Exact prefixes and request schemas are defined in `src/route.ts` and the route modules.

## Requirements

- Node.js 22+
- npm
- PostgreSQL

## Local setup

```bash
npm ci
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

Build and deploy:

```bash
npm run build
npm run prisma:deploy
npm start
```

Default port: `3002`.

## Configuration

Set `DATABASE_URL`, `PORT`, `SERVICE_VERSION`, `GIT_COMMIT`, and the shared `INTERNAL_SERVICE_TOKEN` used by the Gateway and trusted internal callers. Never commit credentials.

## Architecture and security

- The Gateway authenticates browser requests and forwards verified identity context.
- Keep the service private; never expose identity headers as a public authentication mechanism.
- Internal routes must only be reachable from trusted services and must validate the internal token.
- Apply Prisma migrations through the deployment pipeline.

## Project layout

- `src/routes/` and `src/controller/`: API endpoints and request handling.
- `src/middleware/userContext.ts`: user context handling.
- `src/database/` and `prisma/`: PostgreSQL persistence and schema.

## CI

GitHub Actions runs npm install, Prisma Client generation, TypeScript build, and tests when configured. CI needs read access to private NovaMarket npm packages.
