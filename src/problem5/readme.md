# Problem 5 — Product CRUD API

A RESTful CRUD service for `Product` resources, built with **Express 5**, **TypeScript**, **Prisma 7** (MySQL via the MariaDB driver adapter), and **Zod** for request validation. Data lives in a MySQL database and every response is validated on the way in and shaped consistently on the way out.

## Tech stack

| Concern       | Choice                               |
| ------------- | ------------------------------------ |
| Runtime       | Node.js (>= 20.19)                   |
| Web framework | Express 5                            |
| Language      | TypeScript 5                         |
| ORM           | Prisma 7 + `@prisma/adapter-mariadb` |
| Database      | MySQL 8                              |
| Validation    | Zod 4                                |
| Errors        | `http-errors`                        |
| Tests         | Jest + ts-jest                       |

## Project structure

```
src/
├── app.ts                  # Express app: json parser, routes, error handler
├── server.ts               # Entry point (app.listen)
├── config/env.ts           # Loads & validates environment variables
├── routes/                 # Route definitions (/api/products)
├── controllers/            # Thin HTTP adapters -> service calls
├── services/               # Business logic + Prisma access
├── middlewares/            # validate() + errorHandler
├── validators/             # Zod schemas & inferred types
├── types/                  # Shared types (pagination, express augmentation)
└── generated/prisma/       # Prisma client (generated, git-ignored)
prisma/schema.prisma        # Prisma schema
docker-compose.yml          # Local MySQL 8
init.sql                    # Schema + seed data (auto-run by the container)
```

## Configuration

Configuration is provided through environment variables, loaded from a `.env` file at startup and validated in `src/config/env.ts`. If a required variable is missing or invalid, the process logs the problem and exits.

| Variable       | Required | Default       | Description                                         |
| -------------- | -------- | ------------- | --------------------------------------------------- |
| `PORT`         | No       | `3000`        | Port the HTTP server listens on.                    |
| `NODE_ENV`     | No       | `development` | One of `development` or `production`.               |
| `DATABASE_URL` | **Yes**  | —             | MySQL connection string used by the Prisma adapter. |

Create your `.env` by copying the example:

```bash
cp .env.example .env
```

`.env.example`:

```env
PORT=3000
NODE_ENV=development
DATABASE_URL="mysql://admin:password@localhost:3306/test?allowPublicKeyRetrieval=true"
```

The default `DATABASE_URL` matches the credentials in `docker-compose.yml`, so it works out of the box with the bundled database.

## Running the application

### 1. Install dependencies

```bash
npm install
```

### 2. Start the database

The included `docker-compose.yml` runs MySQL 8 and executes `init.sql` on first boot, which creates the `products` (and `users`) tables and seeds sample rows.

```bash
docker compose up -d
```

> The schema/seed is applied only when the data volume is empty (first run). To re-seed from scratch, run `docker compose down -v` and bring it back up.

If you prefer your own MySQL instance, point `DATABASE_URL` at it and apply `init.sql` manually:

```bash
mysql -h <host> -u <user> -p <database> < init.sql
```

### 3. Generate the Prisma client

The Prisma client is generated into `src/generated/prisma` (git-ignored) and must be built before the app runs:

```bash
npx prisma generate
```

### 4. Run the server

Development (auto-reload via `tsx`):

```bash
npm run dev
```

Production build & run:

```bash
npm run build   # compiles TypeScript to dist/
npm start       # runs dist/server.js
```

Once started you'll see `Server running on port 3000`. The API is served under the `/api` prefix.

## Testing

Unit tests use Jest + ts-jest and mock the service layer, so they run without a database:

```bash
npm test          # run once
npm run test:watch
```

## Linting

```bash
npm run lint
```
