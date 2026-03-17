use std::sync::Arc;
use std::time::Duration as StdDuration;

use axum::Router as AxumRouter;
use axum::{
    extract::FromRequestParts,
    http::request::Parts,
    response::{IntoResponse, Response},
};
use better_auth::{
    adapters::SqlxAdapter,
    plugins::{
        AccountManagementPlugin, EmailPasswordPlugin, PasswordManagementPlugin,
        PasskeyConfig, PasskeyPlugin,
        SessionManagementPlugin,
    },
    AuthBuilder, AuthConfig, AxumIntegration, BetterAuth, BodyLimitConfig, CorsConfig, CsrfConfig,
    CurrentSession, OptionalSession, RateLimitConfig, SameSite,
};
use chrono::Duration as ChronoDuration;
use loco_rs::{app::AppContext, environment::Environment, Error, Result};

use crate::settings::{AppSettings, BetterAuthSecuritySettings, BetterAuthSettings};

pub type AppAuth = Arc<BetterAuth<SqlxAdapter>>;

async fn build_auth_with_settings(
    better_auth: &BetterAuthSettings,
    database_url: &str,
    environment: &Environment,
) -> Result<AppAuth> {
    let security = &better_auth.security;
    let same_site = parse_same_site(&security.cookie_same_site)?;
    
    // 本番環境（Production）でのみ強制する厳格なバリデーション
    if matches!(environment, Environment::Production) {
        if !security.cookie_secure {
            return Err(Error::Message(
                "Production Error: BETTER_AUTH_COOKIE_SECURE must be true in production"
                    .to_string(),
            ));
        }
    }

    if matches!(same_site, SameSite::None) && !security.cookie_secure {
        return Err(Error::Message(
            "BETTER_AUTH_COOKIE_SECURE must be true when BETTER_AUTH_COOKIE_SAME_SITE is None"
                .to_string(),
        ));
    }

    let mut config = AuthConfig::new(&better_auth.secret)
        .app_name(env!("CARGO_PKG_NAME"))
        .base_url(&better_auth.base_url)
        .base_path(&better_auth.base_path)
        .trusted_origins(if security.trusted_origins().is_empty() {
            vec![better_auth.base_url.clone()]
        } else {
            security.trusted_origins()
        })
        .password_min_length(security.password_min_length)
        .session_expires_in(ChronoDuration::hours(security.session_expires_hours))
        .session_update_age(ChronoDuration::hours(security.session_update_age_hours));
    config.session.cookie_secure = security.cookie_secure;
    config.session.cookie_http_only = security.cookie_http_only;
    config.session.cookie_same_site = same_site;

    // CSRF保護を有効にする（trusted_originsが設定されていることでオリジンチェックが機能する）
    let csrf_config = CsrfConfig::new()
        .enabled(security.csrf_enabled);

    let adapter = SqlxAdapter::new(database_url)
        .await
        .map_err(|err| Error::Message(format!("failed to initialize sqlx adapter: {err}")))?;

    let auth = Arc::new(
        AuthBuilder::new(config)
            .csrf(csrf_config)
            .cors(build_cors_config(security))
            .rate_limit(build_rate_limit_config(security))
            .body_limit(
                BodyLimitConfig::new()
                    .enabled(security.body_limit_enabled)
                    .max_bytes(security.body_limit_bytes),
            )
            .database(adapter)
            .plugin(
                EmailPasswordPlugin::new()
                    .enable_signup(true)
                    .password_min_length(security.password_min_length),
            )
            .plugin(SessionManagementPlugin::new())
            .plugin(PasswordManagementPlugin::new())
            .plugin(AccountManagementPlugin::new())
            .plugin(PasskeyPlugin::with_config(PasskeyConfig {
                rp_id: better_auth.passkey.rp_id.clone(),
                rp_name: better_auth.passkey.rp_name.clone(),
                origin: better_auth.passkey.origin.clone(),
                challenge_ttl_secs: better_auth.passkey.challenge_ttl_secs,
                allow_insecure_unverified_assertion: better_auth.passkey.allow_insecure_unverified_assertion,
            }))
            .build()
            .await
            .map_err(|err| Error::Message(format!("failed to build better-auth: {err}")))?,
    );

    Ok(auth)
}

fn build_cors_config(security: &BetterAuthSecuritySettings) -> CorsConfig {
    security.cors_allowed_origins().into_iter().fold(
        CorsConfig::new()
            .enabled(security.cors_enabled)
            .allow_credentials(security.cors_allow_credentials),
        |config, origin| config.allowed_origin(origin),
    )
}

fn build_rate_limit_config(security: &BetterAuthSecuritySettings) -> RateLimitConfig {
    RateLimitConfig::new()
        .enabled(security.rate_limit_enabled)
        .default_limit(
            StdDuration::from_secs(security.rate_limit_window_seconds),
            security.rate_limit_max_requests,
        )
        .endpoint(
            "/sign-in/email",
            StdDuration::from_secs(security.sign_in_window_seconds),
            security.sign_in_max_requests,
        )
        .endpoint(
            "/sign-up/email",
            StdDuration::from_secs(security.sign_up_window_seconds),
            security.sign_up_max_requests,
        )
        .endpoint(
            "/forget-password",
            StdDuration::from_secs(security.forget_password_window_seconds),
            security.forget_password_max_requests,
        )
}

fn parse_same_site(value: &str) -> Result<SameSite> {
    match value.to_ascii_lowercase().as_str() {
        "strict" => Ok(SameSite::Strict),
        "lax" => Ok(SameSite::Lax),
        "none" => Ok(SameSite::None),
        other => Err(Error::Message(format!(
            "invalid BETTER_AUTH_COOKIE_SAME_SITE value: {other}"
        ))),
    }
}

pub async fn build_auth(ctx: &AppContext) -> Result<AppAuth> {
    let settings = AppSettings::from_context(ctx)?;
    build_auth_with_settings(&settings.better_auth, &ctx.config.database.uri, &ctx.environment).await
}

pub fn get_auth(ctx: &AppContext) -> Result<AppAuth> {
    ctx.shared_store
        .get::<AppAuth>()
        .ok_or_else(|| Error::Message("better-auth is not configured in shared_store".to_string()))
}

pub async fn mount_routes(router: AxumRouter, ctx: &AppContext) -> Result<AxumRouter> {
    let settings = AppSettings::from_context(ctx)?;
    let better_auth = settings.better_auth;
    let auth = get_auth(ctx)?;
    let auth_service = auth.clone().axum_router().with_state(auth).into_service();

    Ok(router.nest_service(&better_auth.base_path, auth_service))
}

pub struct AuthenticatedSession(pub CurrentSession<SqlxAdapter>);

impl std::ops::Deref for AuthenticatedSession {
    type Target = CurrentSession<SqlxAdapter>;

    fn deref(&self) -> &Self::Target {
        &self.0
    }
}

impl FromRequestParts<AppContext> for AuthenticatedSession {
    type Rejection = Response;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppContext,
    ) -> std::result::Result<Self, Self::Rejection> {
        let auth = get_auth(state).map_err(|err| {
            (
                axum::http::StatusCode::INTERNAL_SERVER_ERROR,
                err.to_string(),
            )
                .into_response()
        })?;

        CurrentSession::from_request_parts(parts, &auth)
            .await
            .map(AuthenticatedSession)
    }
}

pub struct MaybeAuthenticatedSession(pub OptionalSession<SqlxAdapter>);

impl std::ops::Deref for MaybeAuthenticatedSession {
    type Target = OptionalSession<SqlxAdapter>;

    fn deref(&self) -> &Self::Target {
        &self.0
    }
}

impl FromRequestParts<AppContext> for MaybeAuthenticatedSession {
    type Rejection = Response;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppContext,
    ) -> std::result::Result<Self, Self::Rejection> {
        let auth = get_auth(state).map_err(|err| {
            (
                axum::http::StatusCode::INTERNAL_SERVER_ERROR,
                err.to_string(),
            )
                .into_response()
        })?;

        OptionalSession::from_request_parts(parts, &auth)
            .await
            .map(MaybeAuthenticatedSession)
    }
}
