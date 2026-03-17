# Architecture

**Analysis Date:** 2026-03-17

## Pattern Overview

**Overall:** Monolithic Full-Stack MVC with Layered Separation

This is a Rust backend using Loco framework (similar to Rails) with a separate Next.js frontend. The backend implements a three-tier MVC pattern with strong separation between HTTP handlers, business logic, and data persistence. Authentication is centralized via BetterAuth, and the frontend consumes REST APIs.

**Key Characteristics:**
- **Framework-driven:** Loco handles routing, middleware, and app lifecycle
- **Authentication-first:** All endpoints (except auth itself) protected via `AuthenticatedSession` extractor
- **ORM-backed:** Sea-ORM for database abstraction with database entities in `_entities/`
- **Frontend-isolated:** Next.js handles its own build, serves separately in production but proxies to backend in dev
- **Background workers:** Async task processing with configurable queue modes

## Layers

**HTTP Layer (Controllers):**
- Purpose: Handle HTTP requests, deserialize/serialize JSON, apply authentication
- Location: `src/controllers/`
- Contains: Handler functions with `#[debug_handler]` macro, route definitions
- Depends on: Models, AppContext, authentication extractors
- Used by: Axum router mounted in `app.rs`
- Pattern: RESTful routes with CRUD operations on entities

**Business Logic Layer (Models):**
- Purpose: Validate data, define entity behavior, manage persistence
- Location: `src/models/`
- Contains: `ActiveModel` implementations, validators, database entity structs
- Depends on: Sea-ORM entities, validator crate
- Used by: Controllers for CRUD operations
- Pattern: ORM model wrappers with `Validatable` and `ActiveModelBehavior` traits

**Data Access Layer (Database):**
- Purpose: Define schema, generate entity models, manage migrations
- Location: `src/models/_entities/` and `migration/`
- Contains: Auto-generated entity definitions from database schema
- Depends on: Sea-ORM macros
- Used by: Models for database queries
- Database: PostgreSQL (primary) or SQLite (fallback), connection via Sea-ORM

**Authentication Layer:**
- Purpose: User identity verification, session management, password security
- Location: `src/auth/mod.rs`
- Contains: BetterAuth initialization, request extractors (`AuthenticatedSession`, `MaybeAuthenticatedSession`)
- Depends on: BetterAuth crate with SqlxAdapter, app settings
- Used by: Controllers via extractor pattern in handler signatures
- Tables: `users`, `sessions`, `accounts`, `verifications` (BetterAuth tables)

**Settings & Configuration:**
- Purpose: Environment-specific configuration loading
- Location: `src/settings.rs`
- Contains: `AppSettings`, `BetterAuthSettings`, `BetterAuthSecuritySettings` with defaults and parsing
- Used by: Auth initialization in `app.rs`, parsed from YAML config files
- Strategy: Environment variables override defaults, YAML files contain structured config

**Frontend Layer:**
- Purpose: User interface and client-side state management
- Location: `frontend/` (Next.js app)
- Contains: React pages, components, hooks, API clients
- Build: Static export in production (`dist/`), served by Loco static middleware
- Dev: Runs on localhost:3000 with proxy to backend at localhost:5150

**Workers Layer:**
- Purpose: Background task processing
- Location: `src/workers/`
- Contains: `DownloadWorker` (example background job)
- Mode: BackgroundAsync (configurable in config)
- Queue: Registered in `app.rs::connect_workers`

## Data Flow

**Todo Creation Flow:**

1. Frontend (`app/page.tsx::handleAddTodo`) calls `todoClient.add(title)` via fetch
2. HTTP POST `/api/todos` reaches Loco router
3. `controllers::todos::add` handler receives request with `AuthenticatedSession` extractor
4. Extractor validates session with BetterAuth using SqlxAdapter
5. Handler deserializes JSON body into `Params` struct
6. Creates `ActiveModel` with `params.update()`
7. Calls `item.insert(&ctx.db)` (Sea-ORM insert)
8. `ActiveModelBehavior::before_save` runs validator
9. Database insert via PostgreSQL
10. Response serialized to JSON, returned to frontend
11. Frontend updates local state optimistically

**Session Management Flow:**

1. User logs in via `POST /api/auth/sign-in/email` (handled by BetterAuth)
2. BetterAuth validates email/password against `users` table
3. Creates session in `sessions` table with token
4. Returns session cookie (HttpOnly, Secure in production)
5. Frontend calls `authApi.getSession()` → `GET /api/auth/get-session`
6. BetterAuth returns `SessionResponse` with `user` and `session`
7. `AuthProvider` stores in React context
8. `useAuth()` hook provides access throughout app

**Protected Endpoint Access:**

1. Frontend includes session cookie in fetch headers (automatic for same-origin)
2. `AuthenticatedSession` extractor in handler signature
3. Extractor calls `CurrentSession::from_request_parts` from BetterAuth
4. BetterAuth validates session token from cookie
5. If valid, returns user/session data to handler
6. If invalid, returns 401 Unauthorized response

**State Management:**

- **Backend:** Stateless request handling, all state in database
- **Frontend:** React Context for global auth state, local useState for todo lists
- **Optimistic updates:** Frontend updates UI immediately, syncs with server (fallback refetch on error)
- **Session persistence:** HttpOnly cookies (no JS access), secure transport in production

## Key Abstractions

**AuthenticatedSession Extractor:**
- Purpose: Enforce authentication on protected endpoints
- Examples: `src/auth/mod.rs` lines 166-195
- Pattern: Axum `FromRequestParts` trait implementation
- Wraps BetterAuth's `CurrentSession` with custom type for ergonomic handler usage

**TodoModel with Validation:**
- Purpose: Centralize business rules for todos
- Examples: `src/models/todos.rs`
- Pattern: `ActiveModel` with `Validatable` trait
- Ensures title is non-empty before database insert via `before_save` hook

**AppSettings Parsing:**
- Purpose: Type-safe configuration from YAML/env
- Examples: `src/settings.rs`
- Pattern: Struct deserialization with defaults and custom parsing
- Security: Enforces `cookie_secure=true` in production environment

**Todo API Client (Frontend):**
- Purpose: Type-safe HTTP client for backend API
- Examples: `frontend/lib/api.ts`
- Pattern: Object with async methods returning typed Promises
- Handles empty responses (204 No Content) and JSON parsing

## Entry Points

**Backend CLI:**
- Location: `src/bin/main.rs`
- Triggers: `cargo run` or compiled binary execution
- Responsibilities: Bootstraps Loco framework, runs migrations, starts HTTP server on port 5150

**App Bootstrap Hook:**
- Location: `src/app.rs::Hooks` trait implementation
- Triggers: Called by Loco CLI framework
- Responsibilities:
  - `boot()`: Creates app with database connection
  - `after_routes()`: Mounts BetterAuth routes
  - `after_context()`: Builds auth instance and stores in shared state
  - `connect_workers()`: Registers background workers
  - `routes()`: Registers application controllers

**Frontend Entry:**
- Location: `frontend/app/layout.tsx`
- Triggers: Browser requests to `/` or any route
- Responsibilities: Wraps children with `AuthProvider` and `ThemeProvider`, loads session

**Authentication Routes:**
- Location: BetterAuth mounted at `/api/auth/*`
- Endpoints: `/sign-in/email`, `/sign-up/email`, `/sign-out`, `/forget-password`, `/reset-password`, `/get-session`
- Handler: BetterAuth's built-in router (not custom code)

**Todo Routes:**
- Location: `src/controllers/todos.rs::routes()`
- Endpoints: `GET|POST /api/todos`, `GET|PUT|PATCH|DELETE /api/todos/{id}`
- Handlers: `list`, `add`, `update`, `remove`, `get_one`

## Error Handling

**Strategy:** Loco's `Result<T>` type for propagating errors, HTTP status codes for responses

**Patterns:**

- **Database errors:** Sea-ORM `DbErr` → wrapped in `loco_rs::Error` → automatic HTTP 500
- **Validation errors:** `validator::ValidationError` → `loco_rs::Error` → HTTP 400
- **Not found:** `Entity::find_by_id(id).one()` returns `Ok(None)` → converted to `Error::NotFound` → HTTP 404
- **Authentication failure:** BetterAuth returns `None` in extractor → `Unauthorized` response
- **Custom errors:** `Error::Message(string)` for ad-hoc messages

**Frontend error handling:**
- Try-catch around API calls
- Catch block displays toast notification
- Fallback: Refetch data to ensure consistency on failed mutations

## Cross-Cutting Concerns

**Logging:**
- Framework: Tracing with tracing-subscriber
- Config: `src/` crate logs at `debug` level by default, configured in YAML
- Format: Compact (dev) or JSON (production ready)

**Validation:**
- Framework: `validator` crate with custom derive macros
- Pattern: Impl `Validatable` on model's `ActiveModel`, run in `before_save` hook
- Rules: Field-level constraints (length, format, etc.)

**Authentication:**
- Framework: BetterAuth with SqlxAdapter + Axum integration
- Pattern: Request extractors for dependency injection
- Security: Session cookies (HttpOnly, Secure, SameSite), CSRF tokens, rate limiting
- Plugins: EmailPassword, SessionManagement, PasswordManagement, AccountManagement

**CORS & Security:**
- Config-driven: `cors_allowed_origins_csv`, `csrf_enabled`, `rate_limit_enabled` in settings
- Rate limiting: Per-endpoint configuration (sign-in, sign-up, forget-password)
- Trusted origins: Fallback to `base_url` if not specified

**Database Migrations:**
- Framework: Sea-ORM with migration tool
- Location: `migration/src/` with numbered migration files
- Execution: Auto-run on startup via `auto_migrate: true` config
- Tables: `users`, `sessions`, `accounts`, `verifications` (BetterAuth), `todos` (app-specific)

---

*Architecture analysis: 2026-03-17*
