# Problem 6: Scoreboard Module — Specification

Live Top-10 scoreboard. Users complete actions → score increases → leaderboard updates in real time. All score changes are authenticated and abuse-resistant.

---

## API

All routes under `/api/v1`. Mutations require `Authorization: Bearer <jwt>`.

### `POST /scores/increment`

Called by the client after an action completes.

```
Authorization: Bearer <access_token>
Idempotency-Key: <uuid>          ← required; prevents double-credit on retry
```

```json
// Request
{ "actionId": "a3f9c2e1-...", "actionType": "PUZZLE_SOLVED" }

// Response 200
{ "userId": "user_123", "score": 1450, "rank": 7, "topTenChanged": true }
```

| Status | When |
|--------|------|
| `401` | Invalid / expired token |
| `403` | User is banned |
| `409` | Duplicate `Idempotency-Key` or `actionId` (replay) |
| `422` | Unknown `actionType` |
| `429` | Rate limit exceeded |

> `userId` is always taken from the JWT — never from the request body.

### `GET /scores/top?limit=10`

Returns current Top N (default 10, max 100). Public read.

```json
{
  "updatedAt": "2026-07-10T04:20:00Z",
  "leaderboard": [
    { "rank": 1, "userId": "user_9", "username": "ada",   "score": 9800 },
    { "rank": 2, "userId": "user_3", "username": "linus", "score": 9120 }
  ]
}
```

### `GET /scores/me`

Authenticated. Returns `{ userId, score, rank }`.

### `GET /scores/stream` (SSE)

Server-Sent Events. Sends a `snapshot` on connect, then a `leaderboard` event whenever the Top 10 changes.

```
event: leaderboard
data: { "updatedAt": "...", "leaderboard": [...] }
```

---

## Architecture

**Hybrid SQL + Redis + Message Queue.** The write path is decoupled via a queue so the API responds immediately and a worker pool handles the durable write + cache update asynchronously. SQL is the source of truth; Redis Sorted Set serves reads at O(log N); Redis Pub/Sub fans out live updates across API nodes.

```
 Client (action)
     │ POST /increment
     ▼
 Auth/Rate-limit Middleware  ──reject──▶  401/429
     │ userId from JWT
     ▼
 Scoreboard Service
     │  validate + idempotency check
     ├─▶ Message Queue (Kafka / RabbitMQ / Redis Streams)
     │       enqueue {userId, actionType, idempotencyKey}
     └──▶ 202 Accepted  (fast response to client)

 Worker Pool  (consumes from queue)
     ├─▶ SQL DB   INSERT score_events; UPDATE user_scores   ← durable first
     └─▶ Redis    ZADD leaderboard:global <score> <userId>
                  PUBLISH leaderboard:updates (if Top 10 changed)
                       │
 Client (viewer) ◀─────┘  SSE fan-out via Pub/Sub
     GET /scores/top   ──▶  ZREVRANGE (Redis)
     GET /scores/stream ──▶  SUBSCRIBE leaderboard:updates
```

**Why a Message Queue?**
- **Decoupling** — the API and the write/cache logic evolve independently.
- **Spike handling** — millions of concurrent updates queue up instead of overwhelming the DB.
- **Reliability** — if a worker or Redis crashes, messages stay in the queue and are retried on recovery.

---

## Data Model

```sql
-- Durable scores
CREATE TABLE user_scores (
  user_id    VARCHAR(64) PRIMARY KEY,
  score      BIGINT      NOT NULL DEFAULT 0,
  updated_at TIMESTAMP   NOT NULL DEFAULT NOW()
);

-- Idempotency ledger & audit trail
CREATE TABLE score_events (
  id              BIGSERIAL PRIMARY KEY,
  idempotency_key VARCHAR(64) NOT NULL UNIQUE,
  action_id       VARCHAR(64) NOT NULL UNIQUE,
  user_id         VARCHAR(64) NOT NULL,
  action_type     VARCHAR(64) NOT NULL,
  score_delta     INT         NOT NULL,
  created_at      TIMESTAMP   NOT NULL DEFAULT NOW()
);
```

Redis key: `leaderboard:global` (ZSET, member = `user_id`, score = score value)

---

## Execution Flows

### Write path (async via queue)

```mermaid
sequenceDiagram
    participant C as Client
    participant MW as Auth/Rate-limit MW
    participant S as Scoreboard Service
    participant Q as Message Queue
    participant W as Worker
    participant DB as SQL DB
    participant R as Redis

    C->>MW: POST /increment (JWT, Idempotency-Key, actionId)
    MW->>MW: verify JWT, enforce rate limit
    alt invalid or rate limited
        MW-->>C: 401 or 429
    else authorized
        MW->>S: userId from token
        S->>S: validate actionType, check idempotency key
        alt duplicate key
            S-->>C: 409 Conflict
        else new event
            S->>Q: enqueue userId, actionType, idempotencyKey
            S-->>C: 202 Accepted
            Q-->>W: deliver message
            W->>DB: INSERT score_events, UPDATE user_scores score += delta
            W->>R: ZADD leaderboard:global score userId
            opt Top 10 changed
                W->>R: PUBLISH leaderboard:updates new Top 10
            end
        end
    end
```

### Read / live-update path

```mermaid
sequenceDiagram
    participant V as Viewer
    participant API as API node
    participant R as Redis

    V->>API: GET /scores/stream SSE
    API->>R: ZREVRANGE leaderboard:global 0 9
    API-->>V: event snapshot - initial Top 10
    API->>R: SUBSCRIBE leaderboard:updates
    R-->>API: score change published
    API-->>V: event leaderboard - updated Top 10
```

---

## Security

| Concern | Measure |
|---------|---------|
| Authentication | Short-lived JWT (15 min); verified on every mutating request |
| Authorization | `userId` from token only — user cannot target another account |
| Score inflation | Client sends `actionType`; **server** maps it to a delta (no client-supplied score values) |
| Replay / double-credit | `Idempotency-Key` + `actionId` stored with `UNIQUE` constraint → `409` on replay |
| Abuse / bots | Per-user + per-IP rate limit (token bucket in Redis); flag implausible velocity |
| Input hardening | TLS, CORS locked to origin, unknown `actionType` → `422` |

---

## Failure Handling

| Scenario | Behavior |
|----------|----------|
| Worker or Redis crashes | Messages stay in the queue; worker retries on recovery; no data lost |
| Redis unavailable | Reads fall back to SQL; ZSET rebuilt from `user_scores` on recovery |
| SQL write fails | Worker retries (with backoff); Redis and SSE are **not** updated until DB commits |
| SSE disconnect | Client auto-reconnects and receives a fresh snapshot |
| Duplicate delivery | Idempotency ledger (`UNIQUE` constraint) ensures at-most-once score application |

---

## Improvements

1. **Server-issued action tokens** — sign and track `actionId` server-side when the action is dispatched so clients cannot forge completions. Strongest anti-cheat measure.
2. **Broadcast coalescing** — debounce SSE publishes (e.g. 250 ms window) under heavy write load; the < 1 s target still holds.
3. **Skip broadcast if Top 10 unchanged** — most increments don't affect the Top 10; use `topTenChanged` to avoid unnecessary fan-out.
4. **Seasonal leaderboards** — key ZSETs per period (`leaderboard:2026-W28`) with TTLs for weekly/monthly resets.
5. **Observability** — metrics on write latency, `409`/`429` rates, SSE connection count, score velocity; audit trail from `score_events`.
