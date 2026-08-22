# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

This repository currently contains only planning documents and static HTML/CSS prototypes — no application code exists yet. No `package.json`, no build system, no test suite to run. The `apps/`, `packages/` monorepo structure below is a *plan*, not yet built. Check the current directory tree before assuming any command, script, or file exists.

**rentme** is a solo portfolio project replicating the *functional design* of an Indonesian rental marketplace (Raggam), built from scratch with original data/branding/content. Audience is recruiters/engineers evaluating architecture and code quality — the interactive guide (`panduan`) and seeder are first-class features (C9, C10), not afterthoughts.

## Working in this repo

**Start of any task:** open `docs/development/09-sprint-execution.md` first — it's the self-contained execution runbook. Each sprint in §9.5 has 8 points: FE (components/routes, matched to a prototype file), BE (modules/endpoints/schema), FE↔BE integration points (every new endpoint needs a UI entry point), business decisions in play (`KLR-*`/`REQ-*` IDs), required tests (`TC-*` IDs, cited not rewritten), a completion checklist (incl. security/perf evidence + prototype matching), commit strategy, and suggested model/effort. Work sprints in the §3.2 dependency order; read the referenced prototype + §02 + §01 before coding; write tests from the cited TC-IDs before implementing.

**Rules that apply to every sprint** (from §9.1 and §9.4, do not re-derive):
- Never resolve ambiguity by guessing and silently continuing — stop, ask, present options.
- Found a better approach than the plan? Propose it with trade-offs; don't silently diverge.
- Instructions conflicting with the plan → surface the conflict before doing the work.
- Work that changes an architectural decision must **update the docs**, not just the code.
- **No business rules in controllers** — all business rules live in `apps/api/src/domain/`.
- Authorization is validated server-side, at the point that touches data — never inferred from a wrapper or hidden UI.
- Gap with no prototype and no page to derive from → record it in the §9.4 gap table, ask, then keep working on the unaffected part. Don't silently freelance a new screen.

## Where things live

- `docs/development/README.md` — index into the full plan (§0–§9). **Read for any architecture/business-logic question.**
  - `00` context + constraints (C1–C10) · `01` requirements (`REQ-xxx-NN`) · `02` architecture/DB/state machines/API (~1600 lines) · `03` sprint plan · `04` test plan/release gates · `05` deployment · `06` design tokens/SEO · `07` seeder + guide · `08` appendices (decision summary, requirement coverage)
  - `09-sprint-execution.md` — see "Working in this repo" above.
- `docs/design/README.md` — index for 42 static HTML/CSS prototypes (`docs/design/prototypes/`, public/renter/vendor/admin). Open `.html` directly in a browser, no build step. Prototype-matching rules used by every FE sprint's completion checklist are P1–P8, in `09-sprint-execution.md` §9.3.
- `docs/design/PAGE-LIST.md` — source of truth for page scope (built vs. intentionally skipped).
- `docs/design/prototypes/AUDIT-FINDINGS.md` — two rounds of design audit findings, all applied.

`REQ-xxx-NN` traces to sprints (§3) and test cases (§4). `KLR-A…KLR-M` are business decisions from clarification blocks (§1.2.21), bound to letters in `09-sprint-execution.md` §9.1. Text struck through in the plan (`~~like this~~`) marks legacy rules deliberately **not** adopted, reason given inline — don't resurrect without checking why.

## Eight binding constraints (C1–C10, §0.4)

Every sprint must satisfy all of these — non-negotiable:

- **C1/C2** Security and Performance enforced every sprint (explicit verification + CI gates), not a hardening sprint at the end.
- **C3** Next.js App Router, SSR-native; new pages need `generateMetadata` + JSON-LD.
- **C4** Legal/content pages must be real content, not placeholders.
- **C5** NestJS + Fastify; mature libraries only — no custom schedulers/retry/auth/migrations. Sole exception: Postgres `tstzrange` + GiST via manual SQL migrations + typed `$queryRaw` for availability (Prisma doesn't support this natively).
- **C6** Deployment free-tier only + GitHub Actions — no AWS.
- **C7** Jest (+ Supertest + Testcontainers for concurrency) backend, Playwright frontend — unit + integration + e2e required.
- **C8** Design must match §6 token/component system.
- **C9** `npm run seed` → fully explorable system, no empty states.
- **C10** `panduan` is a real product feature, not a README replacement.

## Planned architecture (§2.1)

```
Controllers/Guards/Pipes → Application Services → DOMAIN (pure, no I/O) → Ports → Adapters
```

- Domain code imports nothing from NestJS/Prisma/vendor SDKs — makes business rules testable without DB/HTTP.
- Same rule invoked from controller, scheduled job, or webhook must behave identically (e.g. `autoCancelOrders` and renter's Cancel button share one path).
- Third-party statuses map at the adapter boundary, never leak into domain (raw courier/Xendit statuses).
- Core domain modules: `OrderStateMachine`, `AvailabilityPolicy`, `PricingCalculator`, `CancellationPolicy`, `Ledger`, `BusinessHours`.
- Scheduler: BullMQ repeatable jobs (in-process, per C6). Jobs idempotent on **current state**, not an "already ran" flag — free-tier instances sleep and miss runs.
- Third-party integrations (Xendit, courier, email, WhatsApp, insurance, Dukcapil) sit behind swappable adapters, sandbox/mock mode. **Mocks must implement the same interface including failure modes** — an always-succeeding mock hides the error-handling path.

Planned layout (`02-system-design.md` §2.1.4):
```
apps/api/src/  modules/<feature>/  domain/  infra/{prisma,adapters,queue}/  jobs/
apps/web/app/  (marketplace)/ (admin)/ (legal)/ blog/ panduan/
packages/contracts/  packages/config/
```
Contracts generated from backend's OpenAPI spec — a breaking API change fails frontend typecheck in CI rather than surfacing at runtime.

## Domain/data model conventions (§2.2)

- Postgres, `snake_case`, `BIGSERIAL` PKs, `TIMESTAMPTZ` everywhere, money as `BIGINT` (never `FLOAT`), native enums for status.
- Order status: 16-state machine, actor-restricted transitions, mandatory history. Canonical status dictionary ("Kamus Status") lives in `docs/design/README.md` — single source of truth across all 5 state machines (order, identity, withdrawal, dispute, item publication).
- **Orderline** (not order) is the unit of transaction — own vendor/period/delivery/status/cancellation.
- Every money mutation is a ledger entry.
- Webhooks (Xendit, courier) are untrusted, may arrive duplicated/late/out-of-order — handlers must be idempotent.

## Frontend design-system conventions

- Three shells: `shell-public`, `shell-app` (sidebar), `shell-focus` (checkout, two exits, no cart/bell/menu/sidebar/footer).
- Status badges (`.badge-*`) only for the 5 state machines; attribute badges (`.badge-attr`) visually distinct — never mix families.
- Every toast has one canonical trigger/title in "Peta Aksi → Toast" (`docs/design/README.md`) — don't invent new toast copy.
- Design tokens: `docs/design/prototypes/assets/tokens.css`. Layout rail classes shared, not redefined per page. Numeric/ledger lists always tables, never cards.
- Reduced-motion, focus-trap, keyboard nav in dialogs are **unfinished in prototypes** — implementers must add these.

## Hosting (free-tier, C6)

Vercel Hobby (frontend), Render/Railway (backend — must stay running for BullMQ worker), Neon (Postgres, native `tstzrange`+GiST, DB branching for PR previews). Free-tier backends sleep on idle → jobs state-based/idempotent, GitHub Actions cron hits health endpoint every 10min, job lateness surfaced in admin dashboard rather than hidden.

CI/CD — GitHub Actions only: `ci.yml` (lint→typecheck→unit→integration/Testcontainers→concurrency→build), `security.yml` (audit/secret-scan/CodeQL, blocks merge), `e2e.yml` (Playwright vs. preview deploys), `lighthouse.yml` (budget gate), `deploy-prod.yml` (release tag, manual approval), `keepalive.yml`, `db-backup.yml` (daily). *(No staging environment — production + PR preview deploys only, staging removed post-S2.)*