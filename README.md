# NestJS Backend Template

A production-ready NestJS backend template with security, caching, logging, mail, and auth scaffolding built in. Clone and add your feature modules on top.

## Stack

| Layer | Technology |
|---|---|
| Framework | NestJS 11 |
| Language | TypeScript 5.7 |
| Database | MongoDB (Mongoose 8) + Prisma 6 |
| Cache / Queue | Redis (ioredis 5) |
| Auth | Passport JWT + argon2 + jose |
| Mail | SendGrid |
| Logging | Pino + pino-pretty |
| Validation | class-validator + class-transformer + Joi |
| API Docs | Swagger (OpenAPI 3) |
| Package Manager | pnpm 10 |
| Runtime | Node.js 22.x / 25.x |

## What's included

- **CORS** — dynamic origin whitelist from `ALLOWED_ORIGINS`, loopback allowed in dev
- **Security headers** — Helmet, HPP (HTTP parameter pollution), compression
- **Rate limiting** — `@nestjs/throttler` backed by Redis
- **Global JWT guard** — all routes protected by default; use `@Public()` to opt out
- **CSRF / origin guard** — request origin validation
- **Structured logging** — Pino with pretty output in dev, JSON in prod; request-id propagation; sensitive field redaction
- **Validation pipe** — whitelist + forbid non-whitelisted + transform, error messages stripped in prod
- **Body limits** — configurable JSON and URL-encoded body size caps
- **Content-Type guard** — rejects non-`application/json` bodies on mutation requests
- **SendGrid mail** — verification, password reset, and referral update templates ready
- **Redis module** — shared `RedisService` for direct cache access
- **Health endpoint** — `GET /health`
- **Swagger docs** — enabled via `SWAGGER_ENABLED`, served at `/{SWAGGER_PATH}`
- **Graceful shutdown** — `enableShutdownHooks()` wired
- **Cron scheduler** — `@nestjs/schedule` registered globally
- **Argon2 hashing util** — `src/common/crypto/hash.util.ts`
- **Risk utils** — `src/common/risk/risk.utils.ts`

## Project structure

```
src/
├── main.ts                        # Bootstrap, middleware chain
├── app.module.ts                  # Root module
├── app.controller.ts              # Health + misc top-level routes
├── config/
│   └── env.validation.ts          # Joi schema for all env vars
├── middleware/
│   └── required-headers.middleware.ts
├── common/
│   ├── crypto/hash.util.ts
│   ├── decorators/
│   │   ├── cookies.decorator.ts
│   │   ├── public.decorator.ts    # @Public() — skips JWT guard
│   │   └── skip-csrf.decorator.ts
│   ├── dto/
│   │   ├── success-response.dto.ts
│   │   ├── error-response.dto.ts
│   │   └── csrf-response.docs.ts
│   ├── guard/
│   │   ├── jwt-auth.guard.ts
│   │   └── csrf-origin.guard.ts
│   ├── http/
│   │   ├── cookie-options.ts
│   │   ├── http-error.filter.ts
│   │   ├── path-meta.interceptor.ts
│   │   └── swagger.ts
│   ├── risk/risk.utils.ts
│   ├── security/origin.ts
│   └── utils/external-ref.util.ts
└── modules/
    ├── health/
    ├── mail/
    └── redis/
```

## Getting started

### Prerequisites

- Node.js 22+
- pnpm 10+
- MongoDB instance
- Redis instance

### Local setup (without Docker)

```bash
pnpm install --frozen-lockfile
cp .env .env.development   # or edit .env directly
pnpm start:dev
```

### Local setup (with Docker)

```bash
docker compose -f compose.dev.yml up
```

The app runs on `http://localhost:4002` by default.

## Environment variables

Copy `.env` and fill in the required values:

```bash
cp .env .env.local
```

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | yes | — | `development` \| `staging` \| `production` |
| `PORT` | no | `4000` | HTTP port |
| `LOG_LEVEL` | no | `info` | `fatal` \| `error` \| `warn` \| `info` \| `debug` \| `trace` |
| `ALLOWED_ORIGINS` | yes | — | Comma-separated list of allowed CORS origins |
| `API_URL` | no | — | Public URL of this API |
| `BODY_JSON_LIMIT` | no | `64kb` | Max JSON body size |
| `BODY_URLENCODED_LIMIT` | no | `16kb` | Max URL-encoded body size |
| `SWAGGER_ENABLED` | no | `true` | Enable Swagger UI |
| `SWAGGER_PATH` | no | `docs` | Path to Swagger UI |
| `THROTTLE_LIMIT` | no | `120` | Max requests per TTL window |
| `THROTTLE_TTL_SECONDS` | no | `60` | Rate limit window in seconds |
| `THROTTLE_BLOCK_DURATION_SECONDS` | no | `60` | Block duration after limit hit |
| `COOKIE_DOMAIN` | prod only | — | Cookie domain (e.g. `.yourdomain.com`) |
| `COOKIE_SECURE` | no | `false` | Must be `true` in production |
| `COOKIE_SAMESITE` | no | `lax` | Must be `none` in production |
| `MONGO_URI` | yes | — | MongoDB connection URI |
| `REDIS_URL` | yes | — | Redis connection URI |
| `CACHE_TTL` | no | `60` | Default cache TTL in seconds |
| `SENDGRID_API_KEY` | yes | — | SendGrid API key |
| `MAIL_FROM` | yes | — | Sender email address |
| `MAIL_LOGO_URL` | no | — | Brand logo URL for email templates |
| `JWT_ACCESS_SECRET` | yes | — | Secret for signing access tokens |
| `JWT_REFRESH_SECRET` | yes | — | Secret for signing refresh tokens |
| `JWT_ACCESS_EXPIRES` | no | `15m` | Access token TTL |
| `JWT_REFRESH_COOKIE_DAYS` | no | `7` | Refresh token cookie lifetime in days |

## Scripts

```bash
# Development
pnpm start:dev          # watch mode
pnpm start:debug        # watch + Node inspector

# Build & run
pnpm build              # compile to dist/
pnpm start:prod         # run compiled output

# Code quality
pnpm lint               # ESLint with auto-fix
pnpm format             # Prettier

# Tests
pnpm test               # unit tests
pnpm test:watch         # unit tests in watch mode
pnpm test:cov           # coverage report
pnpm test:e2e           # end-to-end tests

# Dependencies
pnpm audit              # audit prod deps
pnpm audit:full         # audit all deps
pnpm deps:check         # verify lockfile consistency
pnpm deps:outdated      # list outdated packages
```

## Adding a feature module

```bash
nest g module  modules/users
nest g service modules/users
nest g controller modules/users
```

Then import the new module in `app.module.ts` under `// ─── Feature Modules`.

## API docs

Swagger UI is available at `http://localhost:{PORT}/{SWAGGER_PATH}` (default: `http://localhost:4002/docs`) when `SWAGGER_ENABLED=true`.

## License

UNLICENSED — private template.
