# Codebase Structure

**Analysis Date:** 2026-03-17

## Directory Layout

```
better-server/
├── src/                        # Backend Rust source code
│   ├── bin/
│   │   └── main.rs            # CLI entry point
│   ├── app.rs                 # Loco Hooks implementation, app bootstrap
│   ├── lib.rs                 # Module declarations
│   ├── auth/                  # Authentication module
│   │   └── mod.rs             # BetterAuth setup, request extractors
│   ├── controllers/            # HTTP handlers (MVC view/action layer)
│   │   ├── mod.rs
│   │   └── todos.rs           # Todo CRUD endpoints
│   ├── models/                # ORM models and business logic
│   │   ├── mod.rs
│   │   ├── todos.rs           # Todo model with validation
│   │   ├── users.rs           # User model (BetterAuth)
│   │   ├── sessions.rs        # Session model (BetterAuth)
│   │   ├── accounts.rs        # Account model (BetterAuth)
│   │   ├── verifications.rs   # Verification model (BetterAuth)
│   │   └── _entities/         # Auto-generated ORM entities from database
│   ├── workers/               # Background job processors
│   │   ├── mod.rs
│   │   └── downloader.rs      # Example background worker
│   ├── settings.rs            # Configuration loading and parsing
│   ├── data/                  # Data utilities (mostly empty)
│   ├── initializers/          # App initializers (mostly empty)
│   ├── mailers/               # Email sending utilities
│   ├── tasks/                 # CLI tasks (mostly empty)
│   └── fixtures/              # Test fixtures
│
├── frontend/                   # Next.js React frontend
│   ├── app/                   # Next.js app router pages
│   │   ├── layout.tsx         # Root layout with providers
│   │   ├── page.tsx           # Home/todos page
│   │   ├── login/             # Login page
│   │   ├── signup/            # Sign up page
│   │   ├── forgot-password/   # Forgot password page
│   │   ├── reset-password/    # Reset password page
│   │   ├── globals.css        # Global Tailwind CSS
│   │   └── favicon.ico
│   ├── components/            # Reusable React components
│   │   ├── theme-provider.tsx # Dark mode provider
│   │   └── ui/                # shadcn UI components
│   ├── hooks/                 # Custom React hooks
│   │   └── use-auth.tsx       # Auth context and hook
│   ├── lib/                   # Utility functions and API clients
│   │   ├── api.ts             # Todo API client
│   │   ├── auth-api.ts        # Auth API client
│   │   └── utils.ts           # CSS utilities
│   ├── public/                # Static assets
│   ├── tests/                 # Playwright E2E tests
│   ├── package.json
│   ├── next.config.mjs
│   ├── tsconfig.json
│   ├── playwright.config.ts
│   ├── postcss.config.mjs
│   ├── eslint.config.mjs
│   ├── components.json
│   └── dist/                  # Production build output
│
├── migration/                 # Database migrations
│   └── src/
│       ├── lib.rs
│       ├── m20220101_000001_users.rs
│       └── m20260316_152520_todos.rs
│
├── tests/                     # Rust integration tests
│   ├── models/
│   ├── requests/
│   ├── tasks/
│   └── workers/
│
├── config/                    # Environment-specific configuration
│   ├── development.yaml
│   ├── production.yaml
│   └── test.yaml
│
├── examples/
├── .planning/                 # GSD planning documents
├── Cargo.toml
├── docker-compose.yaml
├── Makefile.toml
└── README.md
```

## Directory Purposes

**`src/`:**
- Purpose: Backend application source code
- Contains: Controllers, models, authentication, background jobs, configuration
- Key files: `app.rs` (bootstrap), `auth/mod.rs` (auth), `controllers/todos.rs` (endpoints)

**`src/controllers/`:**
- Purpose: HTTP request handlers
- Contains: RESTful endpoint implementations with parameter validation
- Key files: `todos.rs` defines CRUD endpoints for todo items

**`src/models/`:**
- Purpose: Database models and business logic
- Contains: ORM model definitions, validation rules, database entity re-exports
- Key files: `todos.rs` (todo validation), `_entities/` (auto-generated schema)

**`src/auth/`:**
- Purpose: User authentication and session management
- Contains: BetterAuth initialization, request extractors for protected endpoints
- Key files: `mod.rs` (only file, ~227 lines) with full auth implementation

**`frontend/app/`:**
- Purpose: Page routes (Next.js App Router)
- Contains: Page components for each route (home, login, signup, etc.)
- Key files: `layout.tsx` (root wrapper), `page.tsx` (home/todos)

**`frontend/components/`:**
- Purpose: Reusable UI components
- Contains: shadcn UI components, theme provider
- Key files: `ui/` (buttons, inputs, forms), `theme-provider.tsx`

**`frontend/hooks/`:**
- Purpose: Custom React hooks for shared logic
- Contains: Auth context provider and hook
- Key files: `use-auth.tsx` (auth state management)

**`frontend/lib/`:**
- Purpose: Utility functions and API clients
- Contains: Type-safe fetch wrappers for backend API
- Key files: `api.ts` (todo client), `auth-api.ts` (auth client)

**`frontend/tests/`:**
- Purpose: End-to-end tests with Playwright
- Contains: Test scenarios for auth and todos
- Key files: `auth.spec.ts`, `todo.spec.ts`

**`migration/`:**
- Purpose: Database schema management
- Contains: Numbered migration files for schema changes
- Key files: `m20220101_000001_users.rs`, `m20260316_152520_todos.rs`

**`tests/`:**
- Purpose: Rust integration tests
- Contains: Test cases for models, requests, tasks, workers
- Key files: `requests/auth.rs` (auth tests), `models/todos.rs` (model tests)

**`config/`:**
- Purpose: Environment-specific configuration files
- Contains: YAML files with database URL, auth settings, logging config
- Key files: `development.yaml` (default dev config)

## Key File Locations

**Entry Points:**
- `src/bin/main.rs`: Rust CLI entry point, boots Loco framework
- `frontend/app/layout.tsx`: React root component, mounts providers
- `src/app.rs`: Loco app hooks, defines routes and initialization

**Configuration:**
- `config/development.yaml`: Dev database, auth, logging settings
- `src/settings.rs`: Type-safe config parsing with defaults
- `frontend/next.config.mjs`: Frontend build configuration

**Core Logic:**
- `src/controllers/todos.rs`: CRUD handlers for todos
- `src/models/todos.rs`: Todo model with validation
- `src/auth/mod.rs`: Authentication setup and extractors
- `frontend/app/page.tsx`: Main todo list UI

**Testing:**
- `tests/requests/auth.rs`: Auth endpoint tests
- `tests/models/todos.rs`: Todo model unit tests
- `frontend/tests/auth.spec.ts`: Auth E2E tests
- `frontend/tests/todo.spec.ts`: Todo E2E tests

## Naming Conventions

**Files:**
- Controllers: `{resource}.rs` in `src/controllers/` (e.g., `todos.rs`)
- Models: `{resource}.rs` in `src/models/` (e.g., `todos.rs`)
- Tests: `{context}.rs` in `tests/{type}/` (e.g., `tests/requests/auth.rs`)
- Pages: `page.tsx` in `frontend/app/{route}/` (e.g., `frontend/app/login/page.tsx`)
- Components: PascalCase `.tsx` in `frontend/components/` (e.g., `ThemeProvider.tsx`)

**Directories:**
- Lowercase, plural for collections: `controllers/`, `models/`, `workers/`, `tests/`
- App routes follow URL structure: `app/login/`, `app/signup/`, etc.
- Generated entities: `_entities/` prefix indicates auto-generated code

**Functions:**
- Rust handlers: `snake_case` with action verb (e.g., `add`, `update`, `remove`)
- React components: PascalCase (e.g., `ThemeProvider`, `AuthProvider`)
- React hooks: `use` prefix camelCase (e.g., `useAuth`, `useState`)

**Types:**
- Rust structs: PascalCase (e.g., `ActiveModel`, `Params`, `AppSettings`)
- Rust trait methods: `snake_case` (e.g., `before_save`, `from_request_parts`)
- TypeScript interfaces: PascalCase (e.g., `Todo`, `SessionResponse`, `User`)

## Where to Add New Code

**New Feature (API endpoint):**
- Primary code: `src/controllers/{feature}.rs` (handler), `src/models/{feature}.rs` (model/validation)
- Database: Add migration in `migration/src/m{timestamp}_{name}.rs`
- Tests: `tests/requests/{feature}.rs` for endpoint tests, `tests/models/{feature}.rs` for model tests
- Frontend: Page in `frontend/app/{route}/page.tsx`, API client in `frontend/lib/api.ts`

**New Component/Module:**
- React component: `frontend/components/{ComponentName}.tsx`
- Custom hook: `frontend/hooks/use{HookName}.tsx`
- API client: New function in `frontend/lib/api.ts` or new file `frontend/lib/{service}-api.ts`
- Custom extractor: `src/auth/mod.rs` or new file `src/auth/{extractor}.rs`

**Utilities:**
- Rust helpers: `src/data/` (currently unused, ideal for shared utilities)
- Frontend utilities: `frontend/lib/utils.ts` (currently has `cn` function)
- Shared types: Frontend types in `frontend/lib/auth-api.ts`, backend in model files

**Tests:**
- Rust unit/integration: `tests/{type}/{feature}.rs` (test file mirrors src structure)
- Frontend E2E: `frontend/tests/{feature}.spec.ts`
- Fixtures: `src/fixtures/` for Rust test data

## Special Directories

**`src/models/_entities/`:**
- Purpose: Auto-generated ORM entity definitions from database schema
- Generated by: Sea-ORM tooling during code generation
- Committed: Yes, but regenerated from migrations
- Files: `todos.rs`, `users.rs`, `sessions.rs`, `accounts.rs`, `verifications.rs`
- Pattern: Don't edit directly; regenerate from migrations using Sea-ORM CLI

**`frontend/dist/`:**
- Purpose: Production build output (static HTML/CSS/JS)
- Generated by: `npm run build` (Next.js static export)
- Committed: No (in .gitignore)
- Served by: Loco static middleware when both apps are deployed together

**`frontend/.next/`:**
- Purpose: Development build cache
- Generated by: Next.js during `npm run dev`
- Committed: No (in .gitignore)
- Cleaned by: `npm run build` or manual deletion

**`tests/requests/snapshots/` and `tests/models/snapshots/`:**
- Purpose: Insta snapshot testing (golden file testing)
- Generated by: Insta framework during test runs
- Committed: Yes (stores expected output for regression detection)
- Updated by: `cargo insta review` when tests need to regenerate

**`frontend/tests/`:**
- Purpose: E2E test scenarios with Playwright
- Framework: Playwright Test
- Config: `frontend/playwright.config.ts`
- Run: `npm run test:e2e` in frontend directory
- Reports: `frontend/playwright-report/`, `frontend/test-results/`

---

*Structure analysis: 2026-03-17*
