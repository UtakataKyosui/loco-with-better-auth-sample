# Technology Stack

**Analysis Date:** 2026-03-17

## Languages

**Primary:**
- Rust 2021 edition - Backend server implementation in `src/` and `migration/`
- TypeScript 5.9.3 - Frontend in `frontend/` with strict type checking enabled

**Secondary:**
- JavaScript (ES modules) - Frontend tooling configuration (Next.js config, PostCSS config)

## Runtime

**Environment:**
- Tokio 1.45 - Async Rust runtime with multi-threaded executor
- Node.js - Frontend development and build tooling (managed via pnpm)

**Package Manager:**
- Cargo - Rust package manager (workspace-based in root `Cargo.toml`)
- pnpm 9.0 - JavaScript package manager for frontend (lockfile: `frontend/pnpm-lock.yaml`)

## Frameworks

**Core Backend:**
- Loco-rs 0.16 - Web framework built on Axum, includes MVC patterns, migrations, workers, tasks
- Axum 0.8 - HTTP router and handler framework (integrated via Loco)

**Frontend:**
- Next.js 16.1.6 - React framework with App Router, TypeScript support, static export for production
- React 19.2.4 - UI component library
- TailwindCSS 4.1.18 - Utility-first CSS framework

**Testing:**
- Playwright 1.58.2 - End-to-end testing framework for frontend (`frontend/playwright.config.ts`)
- insta 1.34 - Snapshot testing for Rust with YAML and JSON support
- rstest 0.25 - Parameterized testing for Rust
- serial_test 3.1.1 - Serial test execution for Rust to prevent race conditions

**Build/Dev:**
- PostCSS 8 with TailwindCSS 4.1.18 - CSS processing and Tailwind compilation
- TypeScript 5.9.3 - Type checking via `tsc --noEmit`
- ESLint 9.39.2 - Linting with Next.js config
- Prettier 3.8.1 - Code formatting with Tailwind plugin support

## Key Dependencies

**Critical Backend:**
- BetterAuth 0.9.0 - Authentication framework with email/password, session management, account management plugins
  - Features: Email signup, password management, account management, rate limiting, CSRF protection, CORS
  - Database adapter: SqlxAdapter for PostgreSQL
- SQLx 0.8 - Async SQL toolkit with PostgreSQL driver and Tokio runtime support
- SeaORM 1.1 - ORM for database access with migrations
  - Drivers: SQLite and PostgreSQL support
  - Macros for entity definitions in `src/models/_entities/`

**Backend Utilities:**
- serde 1 + serde_json 1 - Serialization/deserialization
- async-trait 0.1 - Async trait support
- tokio 1.45 - Async runtime with multi-threaded executor
- tracing 0.1 + tracing-subscriber 0.3 - Structured logging with JSON output support
- chrono 0.4 - Date/time handling for sessions and tokens
- uuid 1.6 - Unique identifier generation
- validator 0.20 - Data validation
- regex 1.11 - Regular expression support
- axum-extra 0.10 - Additional Axum utilities (form handling)
- include_dir 0.7 - Embedded file system support

**Frontend Dependencies:**
- @hookform/resolvers 5.2.2 - Form validation resolvers
- react-hook-form 7.71.2 - Form state management and validation
- zod 4.3.6 - TypeScript-first schema validation
- shadcn/ui components via radix-ui 1.4.3 - Accessible UI component library
- @radix-ui/react-label 2.1.8 + @radix-ui/react-slot 1.2.4 - Radix UI primitives
- class-variance-authority 0.7.1 - Component variant management
- lucide-react 0.577.0 - Icon library
- sonner 2.0.7 - Toast notifications
- clsx 2.1.1 - Conditional CSS class binding
- tailwind-merge 3.5.0 - TailwindCSS class merging
- next-themes 0.4.6 - Dark mode and theme management

## Configuration

**Environment:**
- Environment variables via `{{ get_env() }}` template syntax in YAML configs
- Separate configs: `config/development.yaml`, `config/production.yaml`, `config/test.yaml`
- `.env` file present (contains environment configuration, not committed)

**Key Environment Variables:**
- `DATABASE_URL` - PostgreSQL connection string
- `BETTER_AUTH_SECRET` - Auth secret key
- `BETTER_AUTH_BASE_URL` - Auth service base URL
- `BETTER_AUTH_COOKIE_SECURE` - Force HTTPS cookies in production
- `BETTER_AUTH_TRUSTED_ORIGINS` - CORS trusted origins (comma-separated)
- `PORT` - Server port (default 5150)
- `NODE_ENV` - Determines Next.js mode (export for production, dev rewrites for development)

**Build Configuration:**
- `tsconfig.json` - TypeScript strict mode, next.js plugin support, path aliasing (`@/*`)
- `next.config.mjs` - Static export in production, API proxy to `http://localhost:5150/api` in development
- `.rustfmt.toml` - Rust code formatting
- `postcss.config.mjs` - PostCSS with TailwindCSS plugin
- ESLint config via `eslint.config.mjs` using flat config format with Next.js core-web-vitals and TypeScript support

## Platform Requirements

**Development:**
- Rust toolchain (Edition 2021)
- Node.js with pnpm
- PostgreSQL 16 (via Docker: `docker-compose.yaml` provides local development database)

**Production:**
- Linux/cloud deployment platform
- PostgreSQL 16 database
- Web server binding to `0.0.0.0:{PORT}` (default 5150)
- Frontend deployed as static files served from `frontend/dist/` directory
- HTTPS/TLS required (enforced via `cookie_secure: true` in production config)

**Development Workflow:**
- Frontend dev server runs on `http://localhost:3000` with Turbopack
- Backend dev server runs on `http://localhost:5150`
- Frontend proxies `/api` requests to backend in development
- Database migrations run automatically on startup via Loco (`auto_migrate: true`)

---

*Stack analysis: 2026-03-17*
