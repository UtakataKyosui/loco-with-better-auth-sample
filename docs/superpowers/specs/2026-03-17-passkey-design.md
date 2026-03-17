# Passkey Authentication Design

**Date**: 2026-03-17
**Status**: Approved

## Overview

Add Passkey (WebAuthn) authentication to the existing better-server application using the `PasskeyPlugin` from `better-auth` v0.9.0. Users can register Passkeys after logging in (via `/settings`) and use them as a password-free login alternative on the login page.

## Goals

- Allow logged-in users to register one or more Passkeys from a new `/settings` page
- Allow any user to authenticate with a Passkey from the existing `/login` page
- Manage Passkeys (list, rename, delete) from the `/settings` page

## Approach

Use `better-auth`'s built-in `PasskeyPlugin` (simplified WebAuthn mode). This handles challenge generation, round-trip verification, and session creation. Full FIDO2 cryptographic signature verification is not performed by this plugin — acceptable for development/staging; a migration to `webauthn-rs` can be done if full attestation is required later.

## Backend Changes

### 1. `src/settings.rs`

Add `PasskeySettings` struct and a `passkey` field to `BetterAuthSettings`:

```rust
// #[serde(default)] が必要（YAML に passkey ブロックがない環境でも起動できるよう）
pub struct PasskeySettings {
    pub rp_id: String,                           // e.g. "localhost"
    pub rp_name: String,                         // e.g. "Better TODO"
    pub origin: String,                          // e.g. "http://localhost:3000"
    pub challenge_ttl_secs: i64,                 // default: 300
    pub allow_insecure_unverified_assertion: bool, // default: false (本番では必ず false)
}
```

### 2. `src/auth/mod.rs`

Add `PasskeyPlugin` to `AuthBuilder`:

```rust
// PasskeyPlugin にはビルダーメソッドがないため struct literal で構築する
.plugin(PasskeyPlugin {
    config: PasskeyConfig {
        rp_id: settings.passkey.rp_id.clone(),
        rp_name: settings.passkey.rp_name.clone(),
        origin: settings.passkey.origin.clone(),
        challenge_ttl_secs: settings.passkey.challenge_ttl_secs,
        allow_insecure_unverified_assertion: settings.passkey.allow_insecure_unverified_assertion,
    },
})
```

### 3. Migration: `migration/src/m20260317_000001_passkeys.rs`

Sea-ORM migration based on `better-auth` v0.9.0's official migration file (`migrations/005_create_passkey_table.sql`):

```sql
CREATE TABLE IF NOT EXISTS passkeys (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    public_key TEXT NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    credential_id TEXT NOT NULL UNIQUE,
    counter BIGINT NOT NULL DEFAULT 0,
    device_type TEXT NOT NULL DEFAULT 'singleDevice',
    backed_up BOOLEAN NOT NULL DEFAULT FALSE,
    transports TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_passkeys_user_id ON passkeys(user_id);
CREATE INDEX IF NOT EXISTS idx_passkeys_credential_id ON passkeys(credential_id);
```

`down()` は `passkeys` テーブルを `DROP TABLE IF EXISTS passkeys` で削除する。Sea-ORM の `Index::create().if_not_exists()` を両インデックスに適用すること。

Register this migration in `migration/src/lib.rs`.

### 4. Sea-ORM Entity: `src/models/_entities/passkeys.rs`

Generated entity following the existing pattern in `src/models/_entities/`.

### API Endpoints (all under `/api/auth/passkey/`)

| Method | Path | Auth Required | Purpose |
|--------|------|---------------|---------|
| GET | `/passkey/generate-register-options` | Yes | Get WebAuthn registration options |
| POST | `/passkey/verify-registration` | Yes | Complete Passkey registration |
| POST | `/passkey/generate-authenticate-options` | No | Get WebAuthn authentication options |
| POST | `/passkey/verify-authentication` | No | Complete Passkey auth, returns session cookie |
| GET | `/passkey/list-user-passkeys` | Yes | List user's Passkeys |
| POST | `/passkey/delete-passkey` | Yes | Delete a Passkey |
| POST | `/passkey/update-passkey` | Yes | Rename a Passkey |

すべてのエンドポイントは `base_path`（デフォルト `/api/auth`）配下にマウントされる。
例: `GET /api/auth/passkey/generate-register-options`

## Frontend Changes

### New Files

**`frontend/lib/passkey-api.ts`**

Wraps WebAuthn browser API (`navigator.credentials.create()` / `.get()`) and backend API calls. Exposes:
- `registerPasskey(name: string)` — full registration flow
- `authenticateWithPasskey()` — full authentication flow
- `listPasskeys()` — list user's passkeys
- `deletePasskey(id: string)` — delete a passkey
- `updatePasskey(id: string, name: string)` — rename a passkey

**`frontend/app/settings/page.tsx`**

Passkey management page, accessible only when logged in:
- Redirects to `/login` if not authenticated
- Lists registered Passkeys with name and creation date
- "Add Passkey" button triggers WebAuthn registration flow
- Per-Passkey: rename (inline edit) and delete actions
- Uses existing shadcn/ui Card, Button, Input components

### Modified Files

**`frontend/app/login/page.tsx`**

Add "Login with Passkey" button below the existing email/password form:
- Button is hidden if browser does not support `PublicKeyCredential`
- Triggers `authenticateWithPasskey()` → redirects to `/` on success

**`frontend/app/page.tsx`**

Add a "Settings" link in the header pointing to `/settings`.

## Data Flow

### Passkey Registration

```
User (logged in) → /settings → "Add Passkey"
→ GET /api/auth/passkey/generate-register-options
← { challenge, rp, user, ... }
→ navigator.credentials.create(options)
← PublicKeyCredential
→ POST /api/auth/passkey/verify-registration { response, name }
← PasskeyView
→ Update passkey list
```

### Passkey Authentication

```
User → /login → "Login with Passkey"
→ POST /api/auth/passkey/generate-authenticate-options
← { challenge, allowCredentials, ... }
→ navigator.credentials.get(options)
← PublicKeyCredential
→ POST /api/auth/passkey/verify-authentication { response }
← session cookie set
→ Redirect to /
```

## Error Handling

- **Browser not supported**: Hide "Login with Passkey" button (`typeof PublicKeyCredential === 'undefined'`)
- **User cancels WebAuthn prompt**: Fail silently (no toast)
- **Server errors**: Show `sonner` toast (consistent with existing patterns)
- **Unauthenticated access to /settings**: Redirect to `/login`

## Security Notes

- `PasskeyPlugin` verifies challenge round-trips but does NOT perform full FIDO2 signature verification (rpId, origin, authenticatorData, signature)
- `allow_insecure_unverified_assertion` must remain `false` (default)
- For production with strict security requirements, migrate to `webauthn-rs` for full attestation

## Configuration Example

```yaml
# config/development.yaml
settings:
  better_auth:
    passkey:
      rp_id: "localhost"
      rp_name: "Better TODO"
      origin: "http://localhost:3000"
      challenge_ttl_secs: 300
```
