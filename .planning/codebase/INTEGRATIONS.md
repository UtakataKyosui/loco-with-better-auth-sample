# External Integrations

**Analysis Date:** 2026-03-17

## APIs & External Services

**OAuth2/Social Login (Configured but Optional):**
- Google OAuth 2.0 - Optional social authentication via BetterAuth
  - SDK/Client: better-auth 0.9.0 with built-in OAuth plugin support
  - Config: `BETTER_AUTH_GOOGLE_CLIENT_ID`, `BETTER_AUTH_GOOGLE_CLIENT_SECRET`
  - Location: `src/settings.rs` contains config for `google_client_id` and `google_client_secret` in extras

## Data Storage

**Primary Database:**
- PostgreSQL 16 - Main relational database for all application data
  - Connection: `DATABASE_URL` environment variable (default: `postgres://loco:loco@localhost:5432/better-server_development`)
  - ORM: SeaORM 1.1 with SQLx driver
  - Adapter: SqlxAdapter for BetterAuth (in `src/auth/mod.rs`)
  - Connection pooling: Configurable via `DB_MIN_CONNECTIONS`, `DB_MAX_CONNECTIONS`, `DB_CONNECT_TIMEOUT`, `DB_IDLE_TIMEOUT`
  - Migrations: Auto-migrate enabled by default via Loco framework

**Fallback Database Support:**
- SQLite - Optional fallback via SeaORM configuration in `Cargo.toml` (feature: `sqlx-sqlite`)

**File Storage:**
- Local filesystem only - Static files served from `frontend/dist/` directory
- No remote storage service integrated

**Caching:**
- None configured - No explicit caching layer (Redis, Memcached, etc.)

## Authentication & Identity

**Auth Provider:**
- BetterAuth 0.9.0 - Custom in-house authentication framework
  - Implementation: Email/password-based authentication with session management
  - Database tables: `users`, `sessions`, `accounts`, `verifications` (managed by BetterAuth)
  - Adapter: PostgreSQL via SqlxAdapter
  - Location: `src/auth/mod.rs` for auth setup and `src/auth/` directory structure

**Authentication Plugins:**
- EmailPasswordPlugin - Email signup, password-based login
- SessionManagementPlugin - Session creation, validation, expiration
- PasswordManagementPlugin - Password reset, change, recovery
- AccountManagementPlugin - User account lifecycle management

**Session Management:**
- Cookie-based sessions via secure HTTP-only cookies
- Session configuration: `src/settings.rs` with `BetterAuthSecuritySettings`
- Expiration: Default 7 days (`BETTER_AUTH_SESSION_EXPIRES_HOURS=168`)
- Session update age: Default 24 hours (auto-refresh on activity)
- SameSite cookie policy: Default "Lax" in development, "Strict" in production

**Security Features:**
- CSRF Protection: Enabled by default via `BetterAuthCsrfConfig`
- CORS: Configurable via `BETTER_AUTH_CORS_ALLOWED_ORIGINS` or falls back to `BETTER_AUTH_TRUSTED_ORIGINS`
- Rate Limiting:
  - General endpoint limit: 100 requests per 60 seconds
  - Sign-in: 10 requests per 60 seconds
  - Sign-up: 5 requests per 60 seconds
  - Password reset: 3 requests per 300 seconds
  - Location: Rate limit configuration in `src/auth/mod.rs`
- Body Size Limit: Default 512 KB via `BETTER_AUTH_BODY_LIMIT_BYTES`
- Password Policy: Minimum 8 characters (`BETTER_AUTH_PASSWORD_MIN_LENGTH`)

## Monitoring & Observability

**Error Tracking:**
- None configured - No integration with Sentry, DataDog, or similar

**Logs:**
- Structured logging via `tracing` crate with optional JSON output
- Log configuration: `src/app.rs` uses loco-rs logger setup
- Levels: debug (development), info (production)
- Format: compact (configurable to pretty or json)
- Configuration: `config/*.yaml` logger section

**Build SHA Tracking:**
- Optional `BUILD_SHA` or `GITHUB_SHA` environment variable for version tracking in logs
- Location: `src/app.rs` line 37-40

## CI/CD & Deployment

**Hosting:**
- No external hosting provider required - Deployable to any Linux server/cloud platform
- Binding: `0.0.0.0:{PORT}` (default 5150)
- Frontend static export: Deployable to any static file hosting (S3, CloudFront, etc.)

**CI Pipeline:**
- None detected - No GitHub Actions, GitLab CI, or similar configured
- Database: Local PostgreSQL via Docker Compose for development/testing

**Database Infrastructure:**
- Docker Compose for local development: `docker-compose.yaml`
- PostgreSQL 16 service with persistent volume `postgres_data:/var/lib/postgresql/data`
- Default dev credentials: user=loco, password=loco, database=better-server_development

## Environment Configuration

**Required Environment Variables:**
- `DATABASE_URL` - PostgreSQL connection string (required in production)
- `BETTER_AUTH_SECRET` - Auth secret key (required, default "replace-me-in-env" in development)
- `BETTER_AUTH_BASE_URL` - Auth service base URL (required, e.g., `http://localhost:5150`)
- `BETTER_AUTH_COOKIE_SECURE` - Force HTTPS cookies (required true in production)
- `BETTER_AUTH_TRUSTED_ORIGINS` - CORS trusted origins (optional, CSV format)
- `PORT` - Server port (optional, default 5150)
- `APP_HOST` - Public hostname (required in production)

**Optional Environment Variables:**
- `BETTER_AUTH_GOOGLE_CLIENT_ID` - Google OAuth client ID
- `BETTER_AUTH_GOOGLE_CLIENT_SECRET` - Google OAuth client secret
- `BETTER_AUTH_CORS_ALLOWED_ORIGINS` - CORS allowed origins (CSV, overrides trusted origins)
- `BETTER_AUTH_COOKIE_SAME_SITE` - Cookie SameSite policy (default "Lax", use "Strict" in production)
- `BETTER_AUTH_RATE_LIMIT_ENABLED` - Enable rate limiting (default true)
- `DB_CONNECT_TIMEOUT` - Database connection timeout (default 500ms)
- `DB_IDLE_TIMEOUT` - Database idle timeout (default 500ms)
- `DB_MIN_CONNECTIONS` - Minimum pool connections (default 1)
- `DB_MAX_CONNECTIONS` - Maximum pool connections (default 1)

**Secrets Location:**
- `.env` file - Development only (git-ignored)
- Production: Environment variables via deployment platform (Heroku, Railway, AWS, etc.)
- Never commit `.env` or credential files to version control

## Webhooks & Callbacks

**Incoming:**
- `/api/auth/*` - BetterAuth endpoints for signup, signin, password recovery
  - Sign-up: `/api/auth/sign-up/email`
  - Sign-in: `/api/auth/sign-in/email`
  - Forget password: `/api/auth/forget-password`
  - Session verification: `/api/auth/session`
  - Account management: `/api/auth/account/*`
- `/api/todos` - Todo CRUD endpoints (secured with authentication)
  - Location: `src/controllers/todos.rs` with `.prefix("api/todos")`

**Outgoing:**
- None configured - No webhooks sent to external services

## Email Configuration

**SMTP Mailer:**
- SMTP enabled in development: `localhost:1025` (MailHog for local testing)
- Secure: false in development, configurable in production
- Location: `config/development.yaml` mailer section
- Framework: Built-in to Loco-rs, configured but no active email sending implemented in current codebase

**Email Verification:**
- BetterAuth includes email verification tables (`verifications` entity)
- Model: `src/models/_entities/verifications.rs`
- Implementation pending via PasswordManagementPlugin

---

*Integration audit: 2026-03-17*
