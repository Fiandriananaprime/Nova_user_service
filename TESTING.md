# TESTING — Nova_user_service

## Stack and scope
- TypeScript / Fastify 5 / Prisma, Vitest 5.
- Tests cover user profile/account logic, buyer addresses/favorites/preferences, seller activation, data-export dataset builders, controllers, Fastify route contracts, and internal service auth.
- Verified on 2026-12-16: `npx vitest run` -> **7 files, 44 tests passed**; `npm run build` passes.

## Commands
```bash
npm ci
npx vitest run
npm run build
```

## Test inventory
| File | Coverage |
| --- | --- |
| `tests/user.service.test.ts` (new) | Profile read/update validation, duplicate/conflict paths, not-found and authorization errors with mocked repositories. |
| `tests/buyer-account-seller.service.test.ts` (new) | Buyer address/favorites/preferences and seller activation service rules. |
| `tests/controllers-and-routes.test.ts` (new) | Controller response/error contracts and Fastify route registration/validation for buyer, seller, admin, and internal routes. |
| `tests/data-export-dataset.test.ts` | Existing data-export dataset shape tests. |
| `tests/data-export-dataset-extra.test.ts` (new) | Additional dataset edge/empty/missing-record cases for the data-export contract. |
| `tests/internal-service-auth.test.ts` | Internal token enforcement and health exemption. |
| `tests/seller-activation.test.ts` | Existing seller activation flow tests. |

## Endpoint map covered
- Buyer: `/api/buyer/addresses`, `/api/buyer/preferences`, `/api/buyer/favorites/products/:productId` (including invalid UUID validation).
- Internal: `/internal/users`, `/internal/users/:id`, `/internal/users/:id/profile`, `/internal/users/:id/addresses`, `/internal/users/:id/role`, `/internal/data-export/v1/buyer/:id/profile`.
- Internal auth helper/probe: `/health`, protected `/resource`.
- Route test enumerates every documented user/buyer/seller/admin/internal registration from `src/routes` and validates selected payload/query edge cases.

## Environment and test configuration
- `vitest.config.ts` limits tests to `tests/**/*.test.ts` and `src/**/*.test.ts`, excludes `dist`, sets `testTimeout: 15000`.
- Test token is injected per test; no production env values or database credentials are needed.
- Prisma is mocked at the service boundary.

## Mocks and isolation
- Repositories and internal clients are mocks; route tests use stub controllers with real Fastify schemas/middleware/error handler.
- Fastify apps are closed after each request group; test data is local to each test.

## Known gaps and limitations
- No real PostgreSQL connection, data-export worker publish, or HTTP server is started.
- Route contract tests verify registration/validation/selected responses; full DB-backed end-to-end paths are not run in CI.
- UI is out of scope.

## Coverage method
- No coverage threshold is enforced. Use `npx vitest run --coverage` after adding the coverage provider package.
