# Poeage Sales API

Independent backend for Poeage Sales & Lead Generation. It is intentionally separate from Poeage Lead Finder.

## Stack

- Node.js 22 + Express + TypeScript
- PostgreSQL 16+
- Prisma ORM 6.19.3
- JWT authentication, bcrypt password hashing, Zod validation
- Helmet, CORS and rate limiting

## 1. Prerequisites

Install Node.js 22 LTS and Docker Desktop, or use an existing PostgreSQL 16+ instance.

## 2. Configure

```bash
cp .env.example .env
```

Set `DATABASE_URL` and `DIRECT_URL` to the database's direct TLS connection string, and `DATABASE_URL_POOLED` to its pooled TLS connection string. Set `JWT_SECRET` to a unique random value of at least 32 characters. Never commit `.env`.

## 3. Start PostgreSQL

```bash
docker compose up -d db
```

If you use an existing PostgreSQL installation instead, create a database and update `DATABASE_URL`.

## 4. Install and migrate

```bash
npm install
npx prisma generate
npx prisma migrate dev --name init
```

## 5. Run and test

```bash
npm run dev
```

Health check: `GET http://localhost:3000/health`

```bash
npm test
npm run build
```

## API v1

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/auth/register` | Create organization and owner |
| POST | `/api/v1/auth/login` | Login and receive JWT |
| GET | `/api/v1/leads` | List/search leads |
| POST | `/api/v1/leads` | Create lead |
| GET | `/api/v1/leads/:id` | Lead details |
| PATCH | `/api/v1/leads/:id` | Update lead |
| DELETE | `/api/v1/leads/:id` | Delete lead |
| GET/POST | `/api/v1/companies` | List/create companies |
| GET/POST | `/api/v1/activities` | List/create sales activities |
| GET/POST | `/api/v1/deals` | List/create deals |

All endpoints except health and auth require `Authorization: Bearer <token>`.

### Register first owner

```json
{
  "organizationName": "Poeage Technology Private Limited",
  "name": "Account Owner",
  "email": "owner@example.com",
  "password": "use-a-unique-password-at-least-12-chars"
}
```

Do not use a real password in examples, source control or chat.

## Security notes before production

- Registration is currently open for initial development. Before public deployment, disable public registration or protect it with an invitation/admin provisioning flow.
- Use HTTPS, a managed PostgreSQL service, encrypted backups, restricted database network access and secret-manager environment variables.
- Add refresh-token rotation, audit logs, role/permission enforcement, request tracing and automated backup/restore tests before production use.
- Verify organization ownership on every new route. Existing lead/company/activity/deal routes scope reads to the authenticated organization.
- Do not expose this API directly to the ChatGPT plugin until deployed and protected. Add a verified remote MCP server adapter with documented tools and OAuth/API-key authentication, then update the existing plugin using its current release ID.

## Vercel + managed PostgreSQL

Recommended managed database: Prisma Postgres through the Vercel Marketplace. Connect it to the Vercel project and copy its direct and pooled connection strings into the matching environment variables. The API uses `DATABASE_URL_POOLED` for runtime requests; Prisma CLI migrations use `DIRECT_URL` (with `DATABASE_URL` as the schema URL).

For Vercel, push this project to a private GitHub repository, import that repository in Vercel, set the project root to the repository root, and use Node.js 22.x. Vercel detects the Express app in `src/index.ts`; do not add a Dockerfile-based deployment setting. Add the production environment variables before the first production deployment. Use a separate managed database for Preview, and configure matching pooled and direct URLs for each environment.

Run migrations from a trusted local/CI release environment against the production database using `npx prisma migrate deploy`; do not run `migrate dev` in production. After connecting a database or changing environment variables, redeploy the project.

Before enabling public traffic, close or restrict `/api/v1/auth/register` after creating the first owner. Public self-service registration is not appropriate for an internal sales CRM without invitation controls. Also implement role enforcement, refresh-token rotation, audit logging, and backup/restore verification before treating this starter as production-ready.

## Deployment

Build the container with `docker build -t poeage-sales-api .`. Configure production environment variables and run Prisma migrations as a controlled release step (`npx prisma migrate deploy`). Do not use `migrate dev` in production.
