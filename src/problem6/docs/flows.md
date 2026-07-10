# Scoreboard Module — Execution Flow Diagrams

Companion to [`../README.md`](../README.md). All diagrams use [Mermaid](https://mermaid.js.org/) and render natively on GitHub.

---

## 1. Component / architecture diagram

```mermaid
flowchart LR
    subgraph Clients
        A[Action Client<br/>completes an action]
        V[Viewer Browser<br/>watches scoreboard]
    end

    subgraph API[API Service - horizontally scaled]
        MW[Auth &amp; Rate-limit<br/>Middleware]
        SVC[Scoreboard Service<br/>validate / idempotency / enqueue]
        STREAM[Read &amp; Stream Handler<br/>Top 10 + SSE fan-out]
    end

    Q[[Message Queue<br/>Kafka / RabbitMQ / Redis Streams]]

    subgraph Workers[Worker Pool]
        W[Worker<br/>SQL write + Redis update]
    end

    DB[(SQL DB<br/>source of truth<br/>user_scores + score_events)]
    R[(Redis<br/>ZSET leaderboard:global<br/>+ Pub/Sub leaderboard:updates)]

    A -- "POST /scores/increment<br/>(Bearer token)" --> MW
    MW --> SVC
    SVC -- "enqueue event" --> Q
    Q -- "deliver" --> W
    W -- "durable write" --> DB
    W -- "ZADD" --> R
    W -- "PUBLISH update" --> R

    V -- "GET /scores/top" --> STREAM
    V -- "GET /scores/stream (SSE)" --> STREAM
    STREAM -- "ZREVRANGE" --> R
    STREAM -- "SUBSCRIBE leaderboard:updates" --> R
    STREAM -- "event: leaderboard" --> V
```

---

## 2. Write path — score increment (async via queue)

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant MW as Auth and Rate-limit MW
    participant S as Scoreboard Service
    participant Q as Message Queue
    participant W as Worker
    participant DB as SQL DB
    participant R as Redis
    participant SUB as SSE Subscribers

    C->>MW: POST /scores/increment with Bearer token and Idempotency-Key
    MW->>MW: Verify JWT, resolve userId, enforce rate limit
    alt invalid or rate limited
        MW-->>C: 401 or 429
    else authorized
        MW->>S: forward request with userId from token
        S->>S: validate actionType, check idempotency key not seen
        alt duplicate replay
            S-->>C: 409 Conflict
        else new event
            S->>Q: enqueue userId, actionType, idempotencyKey
            S-->>C: 202 Accepted
            Q-->>W: deliver message
            W->>DB: INSERT score_events, UPDATE user_scores score plus delta
            W->>R: ZADD leaderboard:global score userId
            opt Top 10 changed
                W->>R: PUBLISH leaderboard:updates new Top 10
                R-->>SUB: fan out to all API nodes
            end
        end
    end
```

---

## 3. Read + live-update path

```mermaid
sequenceDiagram
    autonumber
    participant V as Viewer
    participant API as API node
    participant R as Redis

    V->>API: GET /scores/stream SSE
    API->>R: ZREVRANGE leaderboard:global 0 9 WITHSCORES
    R-->>API: current Top 10
    API-->>V: event snapshot - initial Top 10
    API->>R: SUBSCRIBE leaderboard:updates

    Note over R,API: another user score change published
    R-->>API: message on leaderboard:updates
    API-->>V: event leaderboard - updated Top 10

    Note over V,API: on disconnect, client auto-reconnects for fresh snapshot
```
