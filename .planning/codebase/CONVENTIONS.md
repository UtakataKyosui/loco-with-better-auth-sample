# Coding Conventions

**Analysis Date:** 2026-03-17

## Naming Patterns

**Files:**
- TypeScript/React components: PascalCase (e.g., `AuthProvider`, `useAuth`, `page.tsx`)
- TypeScript utilities/APIs: camelCase with descriptive suffix (e.g., `api.ts`, `auth-api.ts`, `use-auth.tsx`)
- Rust files: snake_case (e.g., `controllers.rs`, `models.rs`, `todos.rs`)
- Directories: kebab-case for features (e.g., `forgot-password/`, `reset-password/`), snake_case for Rust modules

**Functions:**
- TypeScript/React: camelCase with descriptive verbs (e.g., `handleAddTodo`, `fetchTodos`, `startEditing`)
- Rust: snake_case with descriptive action (e.g., `build_auth_with_settings`, `load_item`, `parse_same_site`)
- React hooks: prefix with `use` and camelCase (e.g., `useAuth`)
- Async functions: prefix with `async` keyword explicitly marked

**Variables:**
- TypeScript/React: camelCase for standard vars (e.g., `newTodo`, `isLoading`, `editingId`)
- TypeScript/React: boolean variables prefixed with `is` or similar predicates (e.g., `isLoading`, `isActionPending`, `sessionCalled`)
- Rust: snake_case for all variables and bindings (e.g., `database_url`, `same_site`, `security`)
- State setters: use `set` prefix (e.g., `setTodos`, `setNewTodo`, `setIsLoading`)

**Types:**
- TypeScript: PascalCase for interfaces, types, and classes (e.g., `Todo`, `User`, `Session`, `SessionResponse`, `AuthContextType`)
- Rust: PascalCase for structs, enums, and traits (e.g., `ActiveModel`, `Entity`, `Model`, `Params`, `Validator`)

**Constants:**
- All CAPS with underscores for config constants (e.g., `TEST_EMAIL`)

## Code Style

**Formatting:**
- Frontend: Prettier is configured with:
  - Print width: 80
  - Indent: 2 spaces
  - No semicolons
  - Double quotes (except for Tailwind-specific cases)
  - Trailing commas: ES5 (include in objects/arrays, not function params)
  - Line ending: LF (Unix)
- Backend: Rustfmt is configured with:
  - Max width: 100
  - Default heuristics for code structuring

**Linting:**
- Frontend:
  - ESLint with Next.js configuration (`eslint-config-next`)
  - Core Web Vitals checks enabled
  - TypeScript strict mode enabled
  - Config file: `/frontend/eslint.config.mjs`
- Backend:
  - Clippy warnings suppressed in specific cases with `#![allow(...)]` attributes
  - Example: `#![allow(clippy::missing_errors_doc)]` in controllers when errors are self-explanatory

## Import Organization

**Order:**
1. External crates/packages (Rust: `use std::...`, `use axum::...`, `use serde::...`)
2. Local module imports (Rust: `use crate::...`)
3. TypeScript: Framework imports first (`react`, `next`, etc.), then third-party packages, then local imports

**Path Aliases:**
- Frontend uses `@/*` alias for root-relative imports (configured in `tsconfig.json`)
  - Example: `import { useAuth } from "@/hooks/use-auth"`

## Error Handling

**Patterns:**
- TypeScript: Try-catch blocks with fallback rendering or error UI
  - Example: `catch (error) { toast.error("Failed to...") }`
  - Use `console.error()` for logging errors in development
- Rust: Result type with `?` operator for error propagation
  - Use `Error::NotFound` for 404 cases
  - Custom error messages via `Error::Message(format!(...))`
  - Validation errors thrown via `Validate` trait implementation

**Error Messages:**
- User-facing: Descriptive toast messages (e.g., "Failed to add todo", "Failed to delete todo")
- Developer-facing: Include context in error messages (e.g., `"failed to initialize sqlx adapter: {err}"`)

## Logging

**Framework:**
- Frontend: `console.error()` for errors, `toast` (from sonner) for user notifications
- Backend: Tracing framework via `tracing` crate (inherited from loco-rs)
  - JSON output configured for structured logging

**Patterns:**
- Log errors on catch blocks: `console.error("context", error)`
- Use sonner toast for user-facing feedback: `toast.success()`, `toast.error()`
- Avoid logging sensitive data (passwords, tokens)

## Comments

**When to Comment:**
- Explain non-obvious business logic (e.g., "楽観的更新: 最新の状態を確実にとるために関数型更新を使用" - optimistic updates)
- Document workarounds or temporary solutions
- Explain complex conditional logic
- JSDoc/TSDoc for public APIs and reusable functions

**JSDoc/TSDoc:**
- Optional in this codebase; used for interfaces and exported functions
- Example style observed: Interface definitions with no comments; simple, readable code is preferred

**Japanese Comments:**
- Codebase uses Japanese comments for implementation details and reasoning
  - Example: "楽観的更新: サーバーの応答を待たずに即座に消す" (Optimistic update: delete immediately without waiting for server response)

## Function Design

**Size:**
- Small, focused functions (10-30 lines typical)
- Async handlers use `#[debug_handler]` macro in Rust for better debugging

**Parameters:**
- TypeScript: Keep parameter lists short; use object destructuring for options
  - Example: `request<T>(url: string, options: RequestInit = {})`
- Rust: Use trait objects and extractors for dependency injection
  - Example: `State(ctx): State<AppContext>` for context injection

**Return Values:**
- TypeScript async functions: Return Promises with explicit type parameters
  - Example: `Promise<Todo[]>`, `Promise<void>`
- Rust: Use `Result<Response>` pattern for handlers; format responses with `format::json()` or `format::empty()`

## Module Design

**Exports:**
- Rust: Pub modules defined in `mod.rs` files with re-exports
  - Example: `pub use super::_entities::todos::{self, ActiveModel, Entity, Model};`
- TypeScript: Named exports preferred; index files for barrel exports

**Barrel Files:**
- Frontend doesn't heavily use barrel files; direct imports preferred
- Backend: `_entities/prelude.rs` used for common imports
- `controllers` module in Rust exposes routes via `pub fn routes()` pattern

## Special Patterns

**Optimistic Updates (Frontend):**
- Update UI immediately before server confirmation
- Example pattern in `/frontend/app/page.tsx`:
  ```typescript
  // Update state immediately
  setTodos((prev) => prev.map(...))

  try {
    // Call server
    await todoClient.update(...)
  } catch (error) {
    // Revert on failure
    fetchTodos()
    toast.error("Failed to update")
  }
  ```

**Validation (Rust):**
- Use `validator` crate with `Validate` trait
- Implement in model's `ActiveModel`
- Example: Title length validation with custom messages
  ```rust
  #[validate(length(min = 1, message = "Title is required."))]
  pub title: String,
  ```

**Authentication (Both):**
- Frontend: Context provider pattern with `useAuth()` hook
- Backend: `AuthenticatedSession` extractor that rejects unauthenticated requests with 401

---

*Convention analysis: 2026-03-17*
