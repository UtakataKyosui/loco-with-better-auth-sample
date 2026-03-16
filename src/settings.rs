use loco_rs::{app::AppContext, Error, Result};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Deserialize, Serialize, PartialEq, Eq)]
pub struct AppSettings {
    pub better_auth: BetterAuthSettings,
}

impl AppSettings {
    pub fn from_context(ctx: &AppContext) -> Result<Self> {
        let settings = ctx
            .config
            .settings
            .as_ref()
            .ok_or_else(|| Error::Message("settings config not configured".to_string()))?;

        Self::from_settings_value(settings)
    }

    pub fn from_settings_value(settings: &serde_json::Value) -> Result<Self> {
        Ok(serde_json::from_value(settings.clone())?)
    }
}

#[derive(Debug, Clone, Deserialize, Serialize, PartialEq, Eq)]
pub struct BetterAuthSettings {
    pub secret: String,
    pub base_url: String,
    #[serde(default = "default_better_auth_base_path")]
    pub base_path: String,
    #[serde(default)]
    pub extra: BTreeMap<String, String>,
}

impl BetterAuthSettings {
    pub fn from_settings_value(settings: &serde_json::Value) -> Result<Self> {
        let app_settings = AppSettings::from_settings_value(settings)?;
        Ok(app_settings.better_auth)
    }
}

fn default_better_auth_base_path() -> String {
    "/api/auth".to_string()
}

#[cfg(test)]
mod tests {
    use super::{AppSettings, BetterAuthSettings};
    use serde_json::json;
    use std::collections::BTreeMap;

    #[test]
    fn parses_app_settings() {
        let settings = json!({
            "better_auth": {
                "secret": "secret-value",
                "base_url": "http://localhost:5150"
            }
        });

        let parsed = AppSettings::from_settings_value(&settings).unwrap();

        assert_eq!(parsed.better_auth.secret, "secret-value");
        assert_eq!(parsed.better_auth.base_url, "http://localhost:5150");
        assert_eq!(parsed.better_auth.base_path, "/api/auth");
    }

    #[test]
    fn parses_better_auth_settings() {
        let settings = json!({
            "better_auth": {
                "secret": "secret-value",
                "base_url": "http://localhost:5150",
                "base_path": "/api/auth",
                "extra": {
                    "github_client_id": "client-id"
                }
            }
        });

        let parsed = BetterAuthSettings::from_settings_value(&settings).unwrap();

        let mut extra = BTreeMap::new();
        extra.insert("github_client_id".to_string(), "client-id".to_string());

        assert_eq!(
            parsed,
            BetterAuthSettings {
                secret: "secret-value".to_string(),
                base_url: "http://localhost:5150".to_string(),
                base_path: "/api/auth".to_string(),
                extra,
            }
        );
    }

    #[test]
    fn defaults_base_path_when_omitted() {
        let settings = json!({
            "better_auth": {
                "secret": "secret-value",
                "base_url": "http://localhost:5150"
            }
        });

        let parsed = BetterAuthSettings::from_settings_value(&settings).unwrap();

        assert_eq!(parsed.base_path, "/api/auth");
        assert!(parsed.extra.is_empty());
    }
}
