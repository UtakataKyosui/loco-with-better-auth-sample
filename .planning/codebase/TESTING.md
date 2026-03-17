# Testing Patterns

**Analysis Date:** 2026-03-17

## Test Framework

**Frontend:**
- **Runner:** Playwright v1.58.2
- **Config:** `frontend/playwright.config.ts`
- **Assertion Library:** Playwright's built-in `expect()`

**Backend:**
- **Runner:** Tokio test harness (`#[tokio::test]`)
- **Config:** Configured in `Cargo.toml` with `loco-rs` testing features
- **Assertion Library:** Standard Rust assertions (`assert_eq!`, etc.)
- **Snapshot Testing:** Insta v1.34 for snapshot-based assertions

**Run Commands:**
```bash
# Frontend: E2E tests
pnpm test:e2e               # Run all Playwright tests
pnpm run test:e2e           # Alternative syntax

# Backend: Unit and integration tests
cargo test                  # Run all tests
cargo test --lib           # Library tests only
cargo test --test          # Integration tests only

# Backend: Specific test file
cargo test --test auth     # Run tests/requests/auth.rs
```

## Test File Organization

**Frontend:**
- **Location:** `frontend/tests/` directory
- **Naming:** `*.spec.ts` pattern
- **Test files:** `auth.spec.ts`, `todo.spec.ts`

**Backend:**
- **Location:** `tests/` directory at project root
- **Structure:** Models, requests, tasks, workers subdirectories
- **Key files:** `tests/requests/auth.rs`, `tests/models/todos.rs`

## Test Structure

**Frontend Pattern:**
- `test.describe()` for grouping related tests
- `test.beforeEach()` for setup
- `page.route()` for API mocking
- `expect()` for assertions

**Backend Pattern:**
- `#[tokio::test]` and `#[serial]` attributes
- `request_config_with_create_db()` for test setup
- `configure_insta!()` macro for snapshot testing
- Helper functions from `tests/requests/prepare_data.rs`

## Mocking

**Frontend:**
- Playwright's built-in route mocking with `page.route()`
- Mock all API calls (authentication, todos endpoints)
- Do NOT mock: UI interactions, page navigation, lifecycle

**Backend:**
- No explicit mocking; uses real SQLite in-memory database
- Fixtures defined in `tests/requests/prepare_data.rs`
- Do NOT mock: Database operations, app initialization

## Fixtures

**Frontend:**
- Inline test data in test files (no separate fixtures directory)
- JSON objects for mock API responses

**Backend:**
- Helper module at `tests/requests/prepare_data.rs`
- Constants: `TEST_EMAIL`, `TEST_PASSWORD`, `TEST_NAME`
- Functions: `sign_up_payload()`, `sign_in_payload()`, `todo_payload()`

## Test Types

**Frontend: E2E Tests (Only)**
- Location: `frontend/tests/auth.spec.ts`, `frontend/tests/todo.spec.ts`
- Coverage: Full user journeys, auth flows, CRUD operations, error handling
- Framework: Playwright with 3 browsers (chromium, firefox, webkit)
- CI behavior: Serial execution, 2 retries, HTML reporter

**Backend: Integration Tests**
- Location: `tests/requests/auth.rs` and other request tests
- Coverage: HTTP endpoints, authentication enforcement, status codes
- Database: Fresh SQLite per test with automatic cleanup
- Isolation: `#[serial]` attribute ensures serial execution

## Common Test Patterns

**Frontend Async Pattern:**
```typescript
test('name', async ({ page }) => {
  await page.route('**/api/endpoint', route => route.fulfill({...}));
  await page.goto('/path');
  await expect(page.locator('.element')).toBeVisible();
});
```

**Backend Integration Pattern:**
```rust
#[tokio::test]
#[serial]
async fn test_name() {
  request_config_with_create_db::<App, _, _>(config, |request, _ctx| async {
    let resp = request.get("/api/path").await;
    assert_eq!(resp.status_code(), 200);
  }).await;
}
```

## Database Testing

**Setup:**
- `request_config_with_create_db()` creates fresh DB per test
- Migrations run automatically
- Tables truncated after test via `app.rs` truncate method

**Truncated tables:**
- todos
- users
- sessions
- accounts
- verifications

## Configuration

**Frontend (Playwright):**
- Base URL: `http://localhost:3000`
- Parallel on local, serial on CI
- Auto-retry on CI: 2 times
- Trace capture: on-first-retry
- Dev server: `pnpm run dev` with reuse

**Backend (Cargo):**
- Test runner: Tokio async runtime
- Dependencies: loco-rs (testing), serial_test, rstest, insta

---

*Testing analysis: 2026-03-17*
