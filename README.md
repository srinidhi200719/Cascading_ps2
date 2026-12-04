# NEXGATE — Multi-Region API Traffic Protection & Quota Enforcement Gateway

NEXGATE is an enterprise full-stack multi-region API gateway, distributed quota coordinator, rate-limiting enforcement plane, and dual-portal SaaS platform (**Admin Control Plane** + **Customer Developer Portal**).

## Quick Start (Single Command)

```bash
npm install && npm start
```

Open **http://localhost:3000** in your browser.

- Zero external services required: uses Node.js built-in `node:sqlite` (`data/nexgate.db`) and an in-process Redis-style atomic store by default.
- Automatically switches to Redis via `ioredis` (with Lua atomic scripts) if `REDIS_URL` is configured.
- Optional container setup included via [Dockerfile](Dockerfile) and [docker-compose.yml](docker-compose.yml).

## Architecture Overview

```mermaid
flowchart LR
  Client["API Client (x-api-key, x-region)"] --> Gateway["Express Gateway (/gateway/:apiId/*)"]
  Gateway --> KeyAuth["SHA-256 Key Auth & Customer Status"]
  KeyAuth --> RegionRouter["Region Health & Round-Robin Router (4 Simulated Edge Pops)"]
  RegionRouter --> Enforcer["Token Bucket + Sliding Window + Daily/Monthly Counters"]
  Enforcer <-->|"Strict Global / Balanced Hybrid Leases"| Coordinator["Global Quota Coordinator (Atomic SQLite Tx + Redis Store)"]
  Enforcer -->|"429 RATE_LIMIT_EXCEEDED + RateLimit Headers"| Client
  Enforcer -->|"Allow + Failover"| Upstream["Primary / Secondary Upstreams (/mock/* or SSRF-Validated URL)"]
  Enforcer --> Telemetry["Usage Logs + Alerts Engine + SSE Live Stream"]
```

## Key Features

- **Gateway Enforcement (`/gateway/:apiId/*`)**:
  - SHA-256 hashed API keys with prefix lookup, scope & expiry checks, overlap rotation, and instant revocation.
  - **Token Bucket** (burst + RPS refill), **Sliding Window Log** (sorted-set RPM protection), and **Atomic Daily/Monthly Counters**.
  - Standard `RateLimit-Limit`, `RateLimit-Remaining`, `Retry-After` headers on responses, plus HTTP `429` JSON error payloads.
  - Built-in mock upstreams (`/mock/orders`, `/mock/payments`, `/mock/health`) with Primary/Secondary health toggles and automatic failover, plus SSRF protection blocking private/internal IP ranges.
- **Global Quota Coordinator & Multi-Region Control**:
  - 4 simulated edge regions (`Mumbai`, `Singapore`, `Frankfurt`, `Virginia` labelled `SIMULATED`) with 5s live SSE heartbeats (`Healthy`, `Degraded`, `Stale`, `Offline`) and automatic failover.
  - Atomic & idempotent lease operations (`allocate`, `request_more`, proportional `rebalance`, `reclaim`, `renew`) guaranteeing outstanding regional allocations never exceed the global budget.
  - Configurable modes (`strict_global`, `balanced_hybrid`, `low_latency`) and coordinator-down behavior (`fail_closed`, `use_leases`, `bounded_overage`), plus policy versioned propagation ACKs.
- **Security & RBAC**:
  - `bcryptjs` password hashing, `HttpOnly` SameSite cookies, CSRF token verification, login rate limiting, active session revocation, optional TOTP MFA (`otplib` + QR), and password re-auth for admin role changes.
  - Strict server-side RBAC: `super_admin`, `system_admin`, `security_admin`, `analyst` (read-only), and `customer` (org-scoped).
- **Dual Portals & Live Traffic Simulator**:
  - **Admin Plane (16 views)**: Overview (live SSE + clickable KPIs + Recharts), Customers (8-tab profile, approvals, CSV export), API Management, API Keys, Quota Management, Rate Limiting Simulator, Global Coordinator, Regional Gateways, Traffic Analytics (P95/P99 + CSV), Traffic Simulator + **One-Click Bypass Demo**, Security Center, Logs & Monitoring, Alerts, Admin Management, Audit Trail, Settings.
  - **Customer Developer Portal (7 views)**: Overview, My APIs + Live Test Console (with 1-click key generation), API Keys, Usage & Quotas + Plan Upgrade Requests, API Docs (copyable cURL), Request Logs, Account Settings.

## Demo Credentials (Demo Environment Only)

| Role | Email | Password | Portal |
| :--- | :--- | :--- | :--- |
| **Demo Admin** | `admin@nexgate.dev` | `Admin@12345` | Admin Plane (`/admin/overview`) |
| **Demo User** | `customer@nexgate.dev` | `Customer@12345` | Developer Portal (`/portal/overview`) |

> Additional seeded accounts (`security@nexgate.dev`, `analyst@nexgate.dev`, `orbit@nexgate.dev`) and initial API keys are printed once in the server console on first seed.

## Automated Smoke Tests

```bash
npm test
```

Verifies 9 end-to-end suites:
1. Login as Super Admin, Analyst, and Customer
2. Requests under burst/RPM limits pass with `RateLimit-*` headers; excess gets HTTP `429`
3. Revoked API keys are rejected (`401 API_KEY_REVOKED`)
4. Policy changes increment version, sync across regions, and update enforcement
5. Unhealthy primary upstream automatically fails over to secondary upstream
6. Concurrent coordinator allocations never oversubscribe global budget
7. Customers cannot read another customer's logs (`403`)
8. Analysts cannot mutate quota policies (`403`)
9. Customer self-registration remains `pending` (blocked `403`) until admin approval

## Demo Walkthrough

1. Sign in on **http://localhost:3000/login** using the clickable **Demo Admin** card.
2. Open **Traffic Simulator** (`/admin/simulator`) and click **Run Bypass Demo** to compare Independent Regional Counters (oversubscribes across 4 regions) vs Balanced Hybrid vs Strict Global with measured throughput and latency charts.
3. Open **Global Coordinator** (`/admin/coordinator`) to test atomic **Allocate**, **Rebalance**, **Reclaim Unused**, and **Simulate Coordinator Down**.
4. Open **API Management** (`/admin/apis`) or **Regional Gateways** (`/admin/regions`) to toggle upstream/region health and observe live failover.
5. Sign out and click **Demo User** to enter the Customer Developer Portal, click **Quick Generate Test Key** in **My APIs & Console** (`/portal/apis`), and send live gateway requests.
