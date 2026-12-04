# Noctra

Noctra is a web application for browsing and reading manga, manhwa, and manhua. It includes a reader, user accounts, bookmarks and reading history, ad-gated chapters, and administration tools.

## Features

- Browse titles, view series details, and read chapters.
- Register and sign in; manage a profile, bookmarks, and reading history.
- Protect ad-gated chapters with server-side access checks.
- Manage catalog content, advertisements, and users through admin pages.
- Store chapter images in private S3-compatible storage and apply personalized server-side watermarks.

## Technology

- Next.js 16 App Router, React 19, and strict TypeScript.
- MySQL 8.4 with Prisma ORM and Prisma Migrate.
- MinIO for local S3-compatible object storage.
- Docker Compose for development and production services.
- Caddy for production TLS termination and HTTP-to-HTTPS redirects.

MySQL is the primary application database. Development-only fallback data does not replace the production database. Redis is not required.

## Repository layout

| Path | Purpose |
| --- | --- |
| `src/app/` | App Router pages and API routes |
| `src/components/` | Shared UI and application components |
| `src/lib/` | Client utilities, data access, authentication, and storage |
| `prisma/` | Database schema, migrations, and seed script |
| `scripts/` | Owner provisioning and backup/restore helpers |
| `tests/` | Vitest unit and regression tests |
| `docker-compose.*.yml`, `Dockerfile*` | Development and production containers |
| `Caddyfile` | Production reverse proxy, TLS, redirects, and headers |

## Prerequisites

For the recommended Docker workflow, install Docker Engine and Docker Compose v2. For running commands directly on the host, also install Bun and Node.js 20 or newer. The project uses `bun.lock` as its dependency lockfile.

> **Known setup issue:** `bun.lock` is out of sync with `package.json` (workspace name, sharp version, and optional WASM dependency). Regenerate and review the Bun lockfile before relying on frozen-lockfile installs or building a fresh Docker image.

## Development with Docker

Start the app, MySQL, and MinIO:

```sh
docker compose -f docker-compose.dev.yml up --build -d
```

Apply the checked-in migrations and load development sample data:

```sh
docker compose -f docker-compose.dev.yml exec app bun run db:deploy
docker compose -f docker-compose.dev.yml exec app bun run db:seed
```

Open [http://localhost:3000](http://localhost:3000). MySQL and MinIO are only reachable on the Compose network; their ports are not published to the host. Data is kept in named Docker volumes.

The development seed creates demo accounts (`owner@noctra.app` / `owner123` and `kael@noctra.app` / `reader123`). These credentials are for local development only and must never be used in production.

Stop the services without deleting their data:

```sh
docker compose -f docker-compose.dev.yml down
```

Do not use `down -v` unless you intentionally want to delete the local database and object-storage volumes.

## Environment configuration

`.env.example` documents the variables used by local and production workflows. Copy it to `.env` only for host-based development or production Compose, then edit the values:

```sh
cp .env.example .env
```

The development Compose file supplies its own internal service URLs and development credentials. For host-based development, configure `DATABASE_URL` and `S3_ENDPOINT` to point to locally available MySQL and MinIO services.

| Variable | Purpose |
| --- | --- |
| `SESSION_SECRET` | Secret used for session and unlock-token signing |
| `DATABASE_URL` | Prisma MySQL connection string |
| `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD` | MySQL Compose credentials |
| `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | S3-compatible storage connection |
| `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY` | MinIO credentials used by production Compose |
| `S3_BUCKET`, `S3_REGION` | Object-storage bucket and region |
| `PUBLIC_URL`, `DOMAIN` | Public application URL and production Caddy hostname |
| `STORAGE_ROOT` | Local filesystem storage path when that adapter is used |
| `SEED_DEMO_ACCOUNTS` | Enables demo users when explicitly set to `true` |

Do not commit `.env` or production credentials. Generate unique strong secrets and passwords for every production service.

## Database and storage

The Prisma schema is in `prisma/schema.prisma`; checked-in SQL migrations are under `prisma/migrations/`.

- Apply existing migrations with `bun run db:deploy`.
- Create and apply a development migration after a schema change with `bun run db:migrate`.
- Generate the Prisma client with `bun run db:generate`.
- Seed sample catalog data with `bun run db:seed`.

Production uses `prisma migrate deploy` at application startup. Do not use `prisma db push` as a production migration strategy. The Compose MinIO initialization service creates the bucket and disables anonymous access. Keep chapter storage private; do not expose the MinIO service publicly.

## Common commands

```sh
bun run dev             # Local Next.js development server
bun run test            # Vitest suite
bun run lint            # ESLint
bunx tsc --noEmit        # TypeScript check
bunx prisma validate    # Validate the Prisma schema
bun run build            # Production build
```

The repository currently has no Playwright configuration or end-to-end test suite.

## Production deployment

1. Point the production domain's DNS records at the server and allow inbound ports 80 and 443.
2. Copy `.env.example` to `.env`; set `DOMAIN` and `PUBLIC_URL` to the real HTTPS hostname.
3. Replace all example passwords and keys with unique strong values. In particular, set `SESSION_SECRET`, `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`, `MINIO_ACCESS_KEY`, and `MINIO_SECRET_KEY`.
4. Build and start the production stack:

   ```sh
   bun run docker:build
   bun run docker:prod
   ```

Caddy obtains and renews TLS certificates and redirects HTTP to HTTPS. Only Caddy publishes ports; the application, MySQL, and MinIO remain on a private Docker network. The application image is multi-stage and runs as a non-root user. Named volumes persist MySQL, MinIO, application storage, and Caddy state.

The first owner account must be provisioned separately after the database is migrated. `scripts/create-owner.sh` requires Bun and a `DATABASE_URL` that can reach the production database; run it only from a trusted administrative environment with private database access. Do not publish the database port to the internet.

Backup and restore helpers are available through `bun run backup`, `bun run backup:weekly`, `bun run backup:monthly`, and `bun run restore`. They are commands, not a scheduler; configure a separate schedule and protect encrypted off-host backups.

## Security notes

- Authorization and chapter entitlement are enforced server-side.
- Chapter objects are private; personalized watermarks support traceability but do not prevent screenshots.
- Production must use HTTPS and strong, unique secrets.
- Never enable demo-account seeding in production.
- Keep database and object-storage ports private, and test backup restoration operationally.

## Further reading

- [Implementation status](IMPLEMENTATION_STATUS.md)
- [Security audit](SECURITY_AUDIT.md)
- [Archived frontend artifacts](download/README.md)
