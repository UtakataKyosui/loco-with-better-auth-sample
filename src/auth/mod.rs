use std::sync::Arc;

use axum::Router;
use better_auth::{
    adapters::MemoryDatabaseAdapter,
    plugins::{
        AccountManagementPlugin, EmailPasswordPlugin, PasswordManagementPlugin,
        SessionManagementPlugin,
    },
    AuthBuilder, AuthConfig, AxumIntegration, BetterAuth,
};
use loco_rs::{app::AppContext, Error, Result};

use crate::settings::AppSettings;

pub type AppAuth = Arc<BetterAuth<MemoryDatabaseAdapter>>;
pub type AppAuthRouter = Router<AppAuth>;

pub async fn build_auth(ctx: &AppContext) -> Result<AppAuth> {
    let settings = AppSettings::from_context(ctx)?;
    let better_auth = settings.better_auth;

    let config = AuthConfig::new(&better_auth.secret).base_url(&better_auth.base_url);

    let auth = Arc::new(
        AuthBuilder::new(config)
            .database(MemoryDatabaseAdapter::new())
            .plugin(EmailPasswordPlugin::new().enable_signup(true))
            .plugin(SessionManagementPlugin::new())
            .plugin(PasswordManagementPlugin::new())
            .plugin(AccountManagementPlugin::new())
            .build()
            .await
            .map_err(|err| Error::Message(format!("failed to build better-auth: {err}")))?,
    );

    Ok(auth)
}

pub async fn build_auth_router(ctx: &AppContext) -> Result<AppAuthRouter> {
    let auth = build_auth(ctx).await?;
    let auth_router = auth.clone().axum_router();

    Ok(auth_router)
}
