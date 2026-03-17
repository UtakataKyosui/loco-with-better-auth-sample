# CONCERNS.md — Technical Debt & Issues

## Tech Debt

| # | Issue | Location | Severity |
|---|-------|----------|----------|
| 1 | Linter suppressions (#[allow(...)]) masking real issues | Various Rust files | Medium |
| 2 | Type casting issues (unsafe coercions) | Backend controllers | Medium |
| 3 | No pagination on list endpoints | API routes | Medium |
| 4 | Optimistic UI updates without rollback | Frontend components | Medium |
| 5 | No request caching strategy | Frontend data fetching | Low |
| 6 | Wasteful data refetching | Frontend queries | Low |
| 7 | No user data partitioning | Database queries | Medium |
| 8 | Memory-only state (no persistence for some UI state) | Frontend | Low |

## Security Concerns

| # | Issue | Details | Priority |
|---|-------|---------|----------|
| 1 | Implicit error handling | Errors swallowed without logging/response | High |
| 2 | Cookie security | Cookie flags (HttpOnly/Secure/SameSite) need audit | High |
| 3 | CORS validation | CORS configuration may be too permissive | High |
| 4 | Secret management | Secrets in environment variables, no rotation strategy | Medium |
| 5 | No rate limiting | API endpoints unprotected against abuse | High |
| 6 | No audit logs | No record of sensitive operations | Medium |

## Performance Bottlenecks

| # | Issue | Impact |
|---|-------|--------|
| 1 | No pagination on list endpoints | Large datasets will cause slow responses |
| 2 | Wasteful data refetching | Unnecessary network requests on each render |
| 3 | No request caching | Same data fetched repeatedly |
| 4 | No database connection pooling configured | Potential connection exhaustion under load |

## Fragile Areas

| # | Area | Risk |
|---|------|------|
| 1 | User isolation in queries | Possible data leakage between users if auth check missed |
| 2 | `unwrap()` calls in tests | Test panics rather than clean failures |
| 3 | Optimistic UI updates | Inconsistent state if server rejects operation |
| 4 | Cascading deletes | Unintended data loss if relationships not handled |
| 5 | Better-Auth pre-1.0 dependency | API instability, breaking changes likely |
| 6 | Loco-rs framework maturity | Limited community support, ecosystem gaps |

## Error Handling Gaps

| # | Gap | Location |
|---|-----|----------|
| 1 | Missing error context in responses | API error handlers |
| 2 | No React error boundaries | Frontend component tree |
| 3 | Unhandled promise rejections | Frontend async operations |

## Scaling Limits

| # | Limit | Threshold |
|---|-------|-----------|
| 1 | No user data partitioning | Will degrade at large user counts |
| 2 | No DB connection pooling | Limits concurrent requests |
| 3 | Memory-only state for some features | Lost on server restart |

## Dependency Risks

| Dependency | Risk | Mitigation |
|-----------|------|------------|
| better-auth (pre-1.0) | Breaking API changes likely | Pin version, monitor changelog |
| React 19 | Compatibility issues with ecosystem libs | Audit all dependencies |
| loco-rs | Framework immaturity, limited docs | Monitor upstream, document workarounds |

## Missing Critical Features

| # | Feature | Impact |
|---|---------|--------|
| 1 | Email verification | Users can sign up with fake emails |
| 2 | Operation feedback (loading/error states) | Poor UX on slow/failed operations |
| 3 | Rate limiting | Vulnerable to brute force and abuse |
| 4 | Audit logging | No trail for sensitive operations |

## Test Coverage Gaps

| # | Gap | Risk |
|---|-----|------|
| 1 | No frontend E2E tests | UI regressions go undetected |
| 2 | No controller unit tests | Business logic errors undetected |
| 3 | Limited auth config tests | Auth edge cases untested |
| 4 | No negative/adversarial tests | Security bypasses untested |
| 5 | No performance tests | Regressions in response times undetected |

---
*Mapped: 2026-03-17*
