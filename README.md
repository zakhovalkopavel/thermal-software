# Thermosolver

Enterprise thermal engineering software — NestJS backend, React SPA, Python data tools, and a source-extractor pipeline.

**Live site:** [https://thermosolver.net/](https://thermosolver.net/)

---

## Overview

Thermosolver calculates thermophysical properties and engineering process models from literature-backed datasets: gases and compounds, metals, refractories and glasses, combustion, heat exchange, recuperators, and transient heat conduction.

The product is aimed at materials and process engineering — furnace design, refractory mixes, fluid and solid properties, and (roadmap) heat treatment / quenching. Algorithms and coefficients cite literature via `RefKey`; datasets are prepared offline in Python (OCR, parsers, compound-data builds) and consumed by the NestJS API and React UI.

**Stack:** NestJS + PostgreSQL + Redis · React 19 / Vite 7 / MUI 7 · Python data & OCR tools · Docker Compose + nginx

**Where we are (~55% overall, December 2026):** calculation core for gases/thermodynamics, combustion, recuperator, thermal exchange, metals, thermal distribution, and most refractory calculators is live. Frontend materials + processes calculators and CMS/admin are in active use. Scientific datasets are still mostly file-based; versioned DB storage, remaining slag-viscosity models, heat-treatment data, and the quench engine are the next roadmap phases.

| Doc | Purpose |
|-----|---------|
| [`docs/PROJECT_ROADMAP.md`](docs/PROJECT_ROADMAP.md) | Human roadmap (phases, diagrams) |
| [`docs/migration/IMPLEMENTATION_STATUS.md`](docs/migration/IMPLEMENTATION_STATUS.md) | Module-by-module progress |
| [`docs/migration/ROADMAP.md`](docs/migration/ROADMAP.md) | Legacy → NestJS migration map |
| [`docs/plans/`](docs/plans/README.md) | Technical plans (DB, quench, source-extractor, …) |

---

## Architecture

```
thermal-software/
├── backend/           ← NestJS REST API + SSR shell
├── frontend/          ← React SPA (materials, processes, CMS, admin)
├── python/            ← NASA thermo, compound-data, OCR, phase diagrams, …
├── shared/            ← Processed datasets, seeds, references
├── services/          ← Source-extractor (FastAPI + UI; compose services)
├── vendor/            ← Git submodules (shared libs)
├── docs/              ← Standards, API specs, algorithms, plans
└── legacy/            ← Archival reference only — not a running service
```

### Docker services (`compose.yml`)

| Service | Role | Access |
|---------|------|--------|
| `nginx` | Reverse proxy (+ TLS in production) | `http://localhost` |
| `backend` | NestJS REST API + SSR | `http://localhost/api/v1` |
| `frontend` | React SPA (Vite) | `http://localhost` |
| `python` | Data / OCR tooling shell | `docker compose exec python bash` |
| `source-extractor` | Extractor API | `http://localhost/source-extractor/` |
| `source-extractor-ui` | Extractor web UI | via nginx `/source-extractor/` |
| `postgres` | Database (CMS + auth) | internal (`localhost:${DB_PORT}`) |
| `redis` | Cache | internal (`localhost:${REDIS_PORT}`) |

`legacy/` has **no** Docker service and is not part of the running system.

---

## Quick Start

### First time

```bash
git clone <this-repo> thermal-software && cd thermal-software
make setup              # submodules + .env + vendor envs
make setup-secrets      # JWT + DB password
make up                 # start compose stack
docker compose ps
```

After changing OCR/Modal keys in `.env`, run `make sync-vendor-env`. To pull newer vendor libs: `make update-submodules`. Full notes: [SETUP.md](SETUP.md), [docs/SHARED_LIBRARIES_SUBMODULES.md](docs/SHARED_LIBRARIES_SUBMODULES.md).

### Every other time

```bash
make up
```

### Access points (local)

| URL | What |
|-----|------|
| `http://localhost` | Frontend SPA |
| `http://localhost/api/v1` | Backend REST API |
| `http://localhost/api/docs` | Swagger / OpenAPI |
| `http://localhost/api/v1/health` | Health check |
| `http://localhost/source-extractor/` | Source-extractor UI / API |
| [https://thermosolver.net/](https://thermosolver.net/) | Production |

CMS seed / DB install: `make db-install` (see [`docs/api/CMS_API_SPEC.md`](docs/api/CMS_API_SPEC.md)).

---

## Current Status — December 2026

| Component | Status | Detail |
|-----------|--------|--------|
| **Thermodynamics** | ✅ Core live | Fluids, gases, solids, dimensionless / HTC, radiation, transport, diffusion, aerodynamics, numeric |
| **Compounds** | ✅ Live | Catalogue search, gas/liquid/solid bounds & constants |
| **Refractory** | ~85% | Mix composition/thermal, packing, PSD, glass viscosity, phase equilibrium, catalogues |
| **Combustion** | ✅ 100% | Solid direct / two-step, fluid, kinetic bed; fuel catalogue |
| **Metals** | ✅ 100% | Table + kCT56 λ; ASM dataset; list + thermal properties |
| **Thermal exchange** | ✅ 100% | Multilayer wall, recuperator HTC |
| **Recuperator** | ✅ 100% | Geometry + optimizer |
| **Thermal distribution** | ✅ 100% | Transient conduction (plates/cylinders/spheres, BCs) |
| **Frontend** | ~60% | Materials + processes calculators, CMS info pages, admin TipTap |
| **CMS / Auth / SSR** | ✅ Live | Pages, site settings, JWT admin, SSR meta bootstrap |
| **Python tools** | ✅ Active | Compound-data, NASA, OCR, phase diagrams, metal-data, … |
| **Source-extractor** | ~85% | API + review UI in compose; full cutover still open |
| **Database** | ~40% | CMS schema/seed; scientific datasets still file-based |
| **E2E tests** | 🔴 | Not started |

**→ Progress detail:** [`docs/migration/IMPLEMENTATION_STATUS.md`](docs/migration/IMPLEMENTATION_STATUS.md)  
**→ Forward roadmap:** [`docs/PROJECT_ROADMAP.md`](docs/PROJECT_ROADMAP.md)

---

## Documentation & Standards

### Getting Started

- **[QUICKSTART.md](QUICKSTART.md)** — Day-to-day cheatsheet
- **[SETUP.md](SETUP.md)** — First-time environment setup

### Code Standards (read before writing code)

- **[docs/CONVENTIONS.md](docs/CONVENTIONS.md)** / **[AGENTS.md](AGENTS.md)** — Mandatory project rules
- **[docs/NAMING_CONVENTIONS.md](docs/NAMING_CONVENTIONS.md)** — File / class / constant naming
- **[docs/CODE_QUALITY_STANDARDS.md](docs/CODE_QUALITY_STANDARDS.md)** — SRP, DTOs, no magic numbers
- **[docs/NUMERICAL_METHODS_CONVENTION.md](docs/NUMERICAL_METHODS_CONVENTION.md)** — Approved numerical wrappers

### Architecture & APIs

- **[docs/INTERFACES_IMPLEMENTATION_INDEX.md](docs/INTERFACES_IMPLEMENTATION_INDEX.md)** — Types / interfaces index
- **[docs/api/THERMODYNAMICS_API_SPEC.md](docs/api/THERMODYNAMICS_API_SPEC.md)** — Fluid / dimensionless / numeric API
- **[docs/api/SOLID_PROPERTIES_API_SPEC.md](docs/api/SOLID_PROPERTIES_API_SPEC.md)** — Solid Cp / λ
- **[docs/api/REFRACTORY_API_SPEC.md](docs/api/REFRACTORY_API_SPEC.md)** — Refractory + catalogues
- **[docs/api/METALS_API_SPEC.md](docs/api/METALS_API_SPEC.md)** — Metals
- **[docs/api/CMS_API_SPEC.md](docs/api/CMS_API_SPEC.md)** — CMS / admin / public pages
- **[docs/services/THERMODYNAMICS_SERVICES.md](docs/services/THERMODYNAMICS_SERVICES.md)** — Thermodynamics service reference
- **[docs/services/COMMON_THERMAL_LIBRARY.md](docs/services/COMMON_THERMAL_LIBRARY.md)** — Common thermal library

### Algorithms & Frontend

- **[docs/algorithms/README.md](docs/algorithms/README.md)** — Algorithm index
- **[docs/frontend/README.md](docs/frontend/README.md)** — Frontend module map and steps

### Ops & Security

- **[docs/ENV_ONLY_POLICY.md](docs/ENV_ONLY_POLICY.md)** — Config via environment only
- **[docs/PRODUCTION_SECRETS.md](docs/PRODUCTION_SECRETS.md)** — Secret management
- **[docs/REPORTS_MANAGEMENT.md](docs/REPORTS_MANAGEMENT.md)** — Reports → `tmp/reports/`
- **[docs/NGINX_ARCHITECTURE.md](docs/NGINX_ARCHITECTURE.md)** — Reverse proxy

### Roadmap & Migration

- **[docs/PROJECT_ROADMAP.md](docs/PROJECT_ROADMAP.md)** — Product roadmap
- **[docs/plans/README.md](docs/plans/README.md)** — Technical plans
- **[docs/migration/ROADMAP.md](docs/migration/ROADMAP.md)** — Migration entry point
- **[docs/migration/IMPLEMENTATION_STATUS.md](docs/migration/IMPLEMENTATION_STATUS.md)** — Progress tracker
- **[docs/migration/](docs/migration/)** — Module checklists and specs

---

## Project Rules

### 1. Docker-only — no Node/Python tooling on the host for app work

```bash
# Never on the host for the app
npm install
npm run test

# Always inside containers
docker compose exec backend npm install package-name
docker compose exec backend npm run test
docker compose exec frontend npm install package-name
docker compose exec python bash
```

### 2. Reports location

All reports and generated output → **`tmp/reports/`** (gitignored).

### 3. Secrets

- Never commit: `.env`, keys, certs, real secrets
- Commit templates only: `.env.example`, `.env.production.example`
- Generate secrets with `make setup-secrets`

### 4. Naming

Follow **[docs/NAMING_CONVENTIONS.md](docs/NAMING_CONVENTIONS.md)**: `kebab-case` files · `PascalCase` classes · `camelCase` variables · `UPPER_SNAKE_CASE` constants.

---

## Common Commands

```bash
# Setup
make setup
make setup-secrets

# Services
make up
make down
make restart

# Logs / shells
make logs
make logs-backend
make logs-frontend
make logs-python
make backend-shell
make frontend-shell
make python-shell
make postgres-shell
make redis-shell

# Tests (always in Docker)
make test-backend
make test-frontend          # typecheck, lint, tests, build, … (OFFLINE=1 skips contract)

docker compose ps
docker compose exec backend npm run test
docker compose exec backend npm run test:cov
docker compose exec backend npm run test:e2e
```

---

## Backend Modules

| Module | Base path | Role |
|--------|-----------|------|
| **Thermodynamics** | `/api/v1/thermodynamics`, `/api/v1/numeric` | Fluid/gas/solid properties, Nu/HTC, radiation, transport, numeric solvers |
| **Compounds** | `/api/v1/compounds` | Compound catalogue, phase bounds, gas constants |
| **Refractory** | `/api/v1/refractory` | Mixes, packing, PSD, glass viscosity, phase equilibrium, product catalogues |
| **Combustion** | `/api/v1/combustion` | Solid / fluid / bed modes + fuels |
| **Metals** | `/api/v1/metals` | Thermal properties (table / kCT56) |
| **Thermal exchange** | `/api/v1/thermal-exchange` | Multilayer wall, recuperator HTC |
| **Recuperator** | `/api/v1/recuperator` | Geometry + design optimizer |
| **Thermal distribution** | `/api/v1/thermal-distribution` | Transient temperature fields |
| **CMS / Auth / SSR** | `/api/v1/...`, document routes | Content pages, admin JWT, SSR shell |

Endpoint contracts live in [`docs/api/`](docs/api/). Swagger: `http://localhost/api/docs`.

There is **no** `modules/furnace/` — legacy furnace combustion is covered by **Combustion** (including bed mode) + **Thermodynamics**.

---

## Frontend

Stack: React 19, Vite 7, MUI 7, TanStack Query, Highcharts.

| Area | Routes | Contents |
|------|--------|----------|
| **Materials** | `/materials/...` | Gases, other materials (phases), metals, refractories, raw materials, glasses, mineral compositions, aqueous solutions |
| **Processes** | `/processes/...` | Combustion, multilayer wall, HTC, recuperator, thermal distribution |
| **CMS (public)** | `/about`, `/overview`, `/info/...` | Section / algorithm docs (KaTeX + Mermaid) |
| **Admin** | `/admin` | TipTap editor, SEO, site settings |

Details: [`docs/frontend/README.md`](docs/frontend/README.md).

---

## Testing

| Code type | Minimum | Target |
|-----------|---------|--------|
| Services / utilities | 80% | 90% |
| Controllers | 70% | 80% |
| DTOs (validation) | 100% | 100% |
| **Overall** | **75%** | **85%** |

Tests live under `backend/test/` (unit + e2e). Run **only inside Docker**:

```bash
make test-backend
docker compose exec backend npm run test -- conventions
docker compose exec backend npm run test:cov
```

Docs: [`docs/TEST_SPECIFICATION.md`](docs/TEST_SPECIFICATION.md), [`docs/SERVICE_TEST_SPEC.md`](docs/SERVICE_TEST_SPEC.md).

---

## Python Tools & Source-Extractor

| Area | Location | Purpose |
|------|----------|---------|
| NASA thermo | `python/src/nasa_thermo/` | NASA-7/9 coefficient parsing |
| Compound data | `python/src/compound_data/` | Build / join processed compound datasets |
| OCR & diagrams | `python/src/ocr/`, `phase_diagrams/`, … | Literature extraction |
| Source-extractor | `services/` + compose | Unified OCR/LLM extract API + review UI |

```bash
make python-shell
# Source-extractor via nginx:
# http://localhost/source-extractor/
```

Outputs → `tmp/reports/`.

---

## License

| Scope | License | Text |
|-------|---------|------|
| Project code (`backend/`, `frontend/`, `python/`, `scripts/`, `services/`, …) | [AGPL-3.0-only](https://www.gnu.org/licenses/agpl-3.0.html) | [`licenses/AGPL-3.0.txt`](licenses/AGPL-3.0.txt) |
| Curated / processed datasets (`shared/processed/`, …) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [`licenses/CC-BY-4.0.txt`](licenses/CC-BY-4.0.txt) |

Summary and exceptions (vendor, `shared/sources/`): [`LICENSE`](LICENSE), [`shared/LICENSE`](shared/LICENSE).

---

**Maintainer:** Pavlo Zakhovalko  
**Last Updated:** December 2026
