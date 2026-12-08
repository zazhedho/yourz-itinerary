<div align="center">

# 🎫 Yourz Itinerary

**Plan trips together. Know what's next.**

A shared trip planner: one source of truth for the whole group, usable at a desk to plan and on a phone while travelling.

![Go](https://img.shields.io/badge/Go-Gin-00ADD8?logo=go&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-GORM-4169E1?logo=postgresql&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Languages](https://img.shields.io/badge/UI-Bahasa%20Indonesia%20%7C%20English-173b9b)

[Quick start](#-quick-start) · [Features](#-features) · [Architecture](#-architecture) · [API](#-api-reference) · [Configuration](#-configuration) · [Contributing](#-extend-the-backend)

</div>

---

## ✨ Features

| | |
|---|---|
| 🗓️ **Trips, days, activities** | Day-by-day itineraries with times, places, coordinates and cost estimates. |
| 👥 **Shared by role** | `owner`, `editor` and `viewer`, added by registered email. The UI hides what a role cannot do. |
| 🎟️ **"Today" first** | The trip opens on the next activity, with a countdown per day and per trip. |
| 🗺️ **Maps & weather** | Google Places search, map pins per day, and a forecast per activity. |
| 🌐 **Bilingual** | Indonesian and English, switchable at any time. |
| 🔐 **Permission-first RBAC** | Permissions, not role names, decide access. Menus are derived from permissions. |
| ⚙️ **Runtime config** | Feature flags and integration settings live in the database and change without a restart. |

<details>
<summary><b>Who is it for?</b></summary>

Anyone planning a trip with other people, from friends and family to small tour groups. One person plans, others co-edit or just follow along. See [`PRODUCT.md`](PRODUCT.md) for users, principles and constraints.

</details>

## 🚀 Quick start

> **You need:** Go, Node.js 20.19+ (or 22.12+), PostgreSQL. Redis is optional.

```bash
# 1. Backend
cp .env.example .env          # then set DB_* and a JWT_KEY of 32+ characters
go run .                      # migrates the schema, then serves http://localhost:8080

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

Health check: `GET /healthcheck`

<details>
<summary><b>Useful commands</b></summary>

| Command | What it does |
|---|---|
| `go run .` | Run migrations (default `-migrate=true`, or `RUN_MIGRATION`), then start the API. |
| `go run . -migrate=false` | Start without migrating. |
| `make run` | Start the API. |
| `make lint` / `make lint-install` | Run (or install) `golangci-lint`. |
| `make hook-install` | Run lint automatically on commit and push. |
| `npm run dev` / `build` / `preview` | Frontend dev server, production build, preview (in `frontend/`). |
| `npm run lint` / `npm test` | Frontend lint and tests (Vitest). |

</details>

## 🧭 Architecture

```mermaid
flowchart LR
    U([Browser / phone]) -->|React SPA| F[frontend]
    F -->|REST + JWT| A[Gin API]
    A --> M{{Permission middleware}}
    M --> H[Handlers] --> S[Services] --> R[Repositories] --> D[(PostgreSQL)]
    S -.optional.-> C[(Redis: sessions, rate limit, permission cache)]
    S -.sync only.-> L[Location Service]
    F -.-> G[Google Maps / Places / Weather]
    F -.-> P[Unsplash photos]
```

Every module follows the same path: `route → handler → service → repository → database`.

### Data model

```mermaid
erDiagram
    TRIP ||--o{ TRIP_MEMBER : has
    TRIP ||--o{ ITINERARY_DAY : contains
    ITINERARY_DAY ||--o{ ITINERARY_ITEM : contains
    USER ||--o{ TRIP_MEMBER : is

    TRIP { string title string destination date start_date date end_date string currency_code }
    TRIP_MEMBER { string role }
    ITINERARY_DAY { int day_number date date string title }
    ITINERARY_ITEM { string title string location_name time start_time time end_time number cost_estimate float latitude float longitude }
```

### Who can do what

| Action | owner | editor | viewer |
|---|:-:|:-:|:-:|
| View trip, days, activities | ✅ | ✅ | ✅ |
| Edit trip, days, activities, reorder | ✅ | ✅ | ❌ |
| Add, remove members and change roles | ✅ | ❌ | ❌ |
| Delete trip | ✅ | ❌ | ❌ |
| Leave trip | ❌ | ✅ | ✅ |

### Project structure

```text
yourz-itinerary/
├── cmd/module-seed/        # SQL generator for menu + permission seeds
├── frontend/               # React + Vite app (see frontend/README.md)
├── infrastructure/
├── internal/
│   ├── domain/  dto/  interfaces/
│   ├── handlers/http/  router/
│   ├── repositories/       # generic CRUD + module-specific queries
│   └── services/           # includes services/shared (role guards)
├── middlewares/
├── migrations/
├── pkg/  utils/
└── main.go
```

Each itinerary feature (trips, members, days, items) owns its own domain, repository, service, handler and routes. Shared access helpers (role constants and guards) live in `internal/services/shared`.

## 🔐 Core principles

### Permission-first RBAC

- `permission` is the runtime source of truth for access control.
- `role` is a label that groups permissions.
- `superadmin` is the only exception and bypasses permission checks.
- Menu visibility is derived from permissions, never assigned by hand.

```mermaid
flowchart LR
    Role -->|groups| Permission
    User -->|has| Role
    Permission -->|resource + action| Check{{PermissionMiddleware}}
    Permission -->|any permission on a module| Menu[Menu appears]
    Menu -->|child permitted| Parent[Parent menu appears]
```

- Endpoints are checked with `PermissionMiddleware(resource, action)`.
- `/api/menus/me` is built from the current user's permissions.
- If a role holds at least one permission for a module, that module's menu can appear automatically; parent menus are included when a permitted child exists.

<details>
<summary><b>Role management flow and menu notes</b></summary>

1. Create a role.
2. Assign permissions to the role.
3. Do **not** assign menus manually; visibility follows permissions.

Menus are code-defined, but some presentation fields can be changed at runtime. Do not create or delete menus through the admin API; structural changes go through code and a migration. This prevents drift between what a user can see and what they can access.

</details>

### Runtime configuration

Values in `app_configs` change without a restart: external URLs, feature toggles, integration and module settings.

| Flag | Meaning | Seeded |
|---|---|---|
| `auth.public_registration_enabled` | Allow public self-registration | active, `true` |
| `auth.register_otp_enabled` | Require OTP for public registration | active, `false` |
| `auth.password_reset_email_enabled` | Email reset tokens instead of returning a development token | active, `false` |

Typed helpers sit on top of `app_configs`: `GetString`, `GetBool`, `GetInt`, `GetDuration`, `IsEnabled`, `DecodeJSON`.

<details>
<summary><b>How a flag resolves (public registration example)</b></summary>

| Stored config | Result |
|---|---|
| missing | allowed (code fallback is `true`) |
| `is_active = false` | allowed (config ignored, fallback used) |
| `is_active = true`, `value = true` | allowed |
| `is_active = true`, `value = false` | **disabled** |

A missing or inactive key returns the fallback. A parse error is returned only when an active config holds an invalid value. For flags, `is_active` decides whether the stored value overrides the code fallback; the on/off value itself is in `value`.

</details>

## 🧩 Modules

**System:** Authentication and profile · Users · Roles · Permissions · Menus · Configurations · Locations · Sessions (when Redis is enabled)

**Itinerary:** Trips (create, list, detail, update, delete) · Trip Members (add, update role, remove, leave) · Itinerary Days (create, update, delete) · Itinerary Items (create, update, delete, reorder, coordinates)

## 📡 API reference

All itinerary endpoints require a JWT. Click a group to expand it.

<details open>
<summary><b>Itinerary</b></summary>

| Method | Path | Who | Purpose |
|---|---|---|---|
| `POST` | `/api/trips` | any user | Create trip (creator becomes owner) |
| `GET` | `/api/trips` | member | List trips you belong to |
| `GET` | `/api/trips/:id` | member | Trip detail with members, days and items |
| `PUT` | `/api/trips/:id` | owner, editor | Update trip metadata |
| `DELETE` | `/api/trips/:id` | owner | Soft-delete trip |
| `POST` | `/api/trips/:id/members` | owner | Add member by registered email |
| `PUT` | `/api/trips/:id/members/:member_id` | owner | Change member role |
| `DELETE` | `/api/trips/:id/members/:member_id` | owner | Remove member |
| `DELETE` | `/api/trips/:id/leave` | non-owner | Leave trip |
| `POST` | `/api/trips/:id/days` | owner, editor | Create day |
| `PUT` | `/api/itinerary-days/:id` | owner, editor | Update day |
| `DELETE` | `/api/itinerary-days/:id` | owner, editor | Soft-delete day |
| `POST` | `/api/itinerary-days/:id/items` | owner, editor | Create activity |
| `PUT` | `/api/itinerary-items/:id` | owner, editor | Update activity |
| `DELETE` | `/api/itinerary-items/:id` | owner, editor | Soft-delete activity |
| `PUT` | `/api/itinerary-days/:id/items/reorder` | owner, editor | Reorder activities |

</details>

<details>
<summary><b>Authentication and users</b></summary>

`POST /api/user/register` · `POST /api/user/register/otp/send` · `POST /api/user/login` · `POST /api/user/google/login` · `POST /api/user/refresh-token` · `POST /api/user/forgot-password` · `POST /api/user/reset-password` · `POST /api/user/logout` · `GET /api/user` · `GET /api/users`

Session routes exist only when Redis is available: `GET /api/user/sessions` · `DELETE /api/user/session/:session_id` · `POST /api/user/sessions/revoke-others`

</details>

<details>
<summary><b>Roles, permissions, menus, configs, audits</b></summary>

- **Roles:** `GET /api/roles` · `POST /api/role` · `GET|PUT|DELETE /api/role/:id` · `POST /api/role/:id/permissions`
- **Permissions:** `GET /api/permissions` · `GET /api/permissions/me` · `POST /api/permission` · `GET|PUT|DELETE /api/permission/:id`
- **Menus:** `GET /api/menus/active` · `GET /api/menus/me` · `GET /api/menus` · `GET|PUT /api/menu/:id`
- **Configs:** `GET /api/configs` · `GET|PUT /api/config/:id`
- **Audits:** `GET /api/audits` · `GET /api/audit/:id`

</details>

<details>
<summary><b>Locations</b></summary>

`GET /api/location/province` · `GET /api/location/city?province_code=11` · `GET /api/location/district?city_code=1101` · `GET /api/location/village?district_code=110101` · `POST /api/location/sync` · `GET /api/location/sync/:id`

- PostgreSQL is the source of truth; Redis is only a runtime cache.
- The shared Location Service is used only to sync/import into the database.
- Sync runs asynchronously: start it with `POST /api/location/sync`, then poll `GET /api/location/sync/:id`.
- Use scoped sync for regular updates; `level=all` is for the initial bootstrap (full hierarchical import).

</details>

A ready-made Postman collection is in [`postman/`](postman/starter-kit.postman_collection.json).

## ⚙️ Configuration

Copy `.env.example` to `.env`.

<details open>
<summary><b>Required</b></summary>

| Variable | Notes |
|---|---|
| `APP_NAME`, `APP_ENV`, `PORT` | Application basics |
| `DATABASE_URL` | Or, when empty: `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_NAME`, `DB_PASS`, `DB_SSLMODE` |
| `JWT_KEY` | 32+ characters; use a random secret in production |
| `JWT_EXP` | Token lifetime |
| `PATH_MIGRATE` | Migration path |

</details>

<details>
<summary><b>Optional but recommended</b></summary>

- **Redis** for sessions and rate limiting. When any Redis env is set, the `REDIS_URL`, `REDIS_PORT` and `REDIS_DB` formats are validated.
- **Permission cache:** `PERMISSION_CACHE_TTL` or `PERMISSION_CACHE_TTL_SECONDS` (default `5m`). Applies only with Redis; otherwise permissions are read from the database. Entries are invalidated after role-permission, permission, user-role and user-delete mutations; the TTL is the fallback if invalidation fails.
- **Location Service:** `LOCATION_SERVICE_BASE_URL` (default `https://location-service-y7si.onrender.com`) and `LOCATION_SERVICE_TIMEOUT_SECONDS` (default `20`).
- **Storage** for file uploads. When storage env is set, the provider and credentials are validated.
- **Google login:** `GOOGLE_CLIENT_ID` or `GOOGLE_CLIENT_IDS`.
- **SMTP** for register OTP and password reset email. When SMTP env is set, `SMTP_HOST`, `SMTP_PASS`, `SMTP_FROM` and `SMTP_PORT` formats are validated.

</details>

Frontend configuration (`VITE_API_URL`, Google keys) is documented in [`frontend/README.md`](frontend/README.md).

## 🖥️ Frontend

React 19 + Vite, bilingual (ID/EN), designed as a *field journal*: each trip is a notebook, each day is a page with a coloured index tab, "now" is marked with a highlighter, and a "Today" strip answers *what's next?* first.

- Product truth: [`PRODUCT.md`](PRODUCT.md) · Design system: [`DESIGN.md`](DESIGN.md)
- Language switch in the shell; default follows the browser, saved on the device.
- Mobile-first with a bottom nav; from 992px a left rail with timeline and map side by side.
- Accessibility target: WCAG AA (4.5:1 text, 44px touch targets, visible focus, reduced motion).

## 🛠️ Extend the backend

<details>
<summary><b>Add a new module (permission-first)</b></summary>

**1. Backend layers**

Create `internal/domain/<module>`, `internal/dto`, `internal/interfaces/<module>`, `internal/repositories/<module>`, `internal/services/<module>`, `internal/handlers/http/<module>`, and register routes in `internal/router/router.go`.

- Reuse `internal/repositories/generic.GenericRepository[T]` for `Store`, `GetByID`, `GetAll`, `Update`, `Delete`.
- Embed `interfacegeneric.GenericRepository[T]` in the module repository interface.
- Configure searchable columns, allowed filters and sortable columns with `repositorygeneric.QueryOptions`.
- Add custom repository methods only for business-specific queries (joins, aggregates, transactions).

**2. Migration**

Create the business table(s), one `menu_items` row, and the `permissions` rows for the **same resource name** (menu `projects` ↔ permission resource `projects`). That match is what lets menus derive from permissions. Add default `role_permissions` if needed.

**3. Protect routes**

```go
mdw.PermissionMiddleware("projects", "list")
mdw.PermissionMiddleware("projects", "view")
mdw.PermissionMiddleware("projects", "create")
mdw.PermissionMiddleware("projects", "update")
mdw.PermissionMiddleware("projects", "delete")
```

Avoid role-name checks for module access, except the explicit `superadmin` case.

</details>

<details>
<summary><b>Generate menu and permission seed SQL</b></summary>

```bash
go run ./cmd/module-seed \
  --name projects \
  --display-name "Projects" \
  --path /projects \
  --icon bi-folder \
  --order-index 905
```

Prints SQL for one `menu_items` row, the matching `permissions` rows, and optional default `role_permissions`. This prevents mismatches such as `menu_items.name = projects` vs `permissions.resource = project`.

Optional flags: `--parent-name education` · `--resource reports` · `--actions list,view,export` · `--grant-roles admin,superadmin`. With `--parent-name`, a `parent_id` subquery is generated so nested menus stay declarative.

</details>

> **Notes**
> - `role_menus` still exists in the base schema for compatibility; runtime access control does not use it.
> - For new modules, prefer the permission-based design from the start.
> - Reuse the generic repository for common CRUD and list queries; keep module repositories for custom queries only.

---

<details>
<summary><b>🇮🇩 Ringkasan Bahasa Indonesia</b></summary>

**Yourz Itinerary** adalah perencana perjalanan bersama. Satu orang menyusun rencana, anggota lain ikut mengedit atau sekadar mengikuti.

- **Jalankan:** salin `.env.example` ke `.env`, jalankan `go run .` (migrasi otomatis lalu server menyala), kemudian `cd frontend && npm install && npm run dev`.
- **Peran:** `owner` (semua), `editor` (ubah trip, hari, aktivitas), `viewer` (hanya lihat).
- **Akses berbasis izin:** izin (permission) menentukan akses, bukan nama peran. Menu muncul otomatis dari izin.
- **Konfigurasi runtime:** flag seperti registrasi publik dan OTP disimpan di database dan bisa diubah tanpa restart.
- **Tampilan:** dwibahasa (Indonesia/Inggris), dengan strip "Hari ini" yang menampilkan aktivitas berikutnya.

</details>
