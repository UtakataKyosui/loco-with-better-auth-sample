use loco_rs::{config::Config, Error, Result};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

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
    pub fn from_config(config: &Config) -> Result<Self> {
        let settings = config
            .settings
            .as_ref()
            .ok_or_else(|| Error::Message("settings config not configured".to_string()))?;

        Self::from_settings_value(settings)
    }

    pub fn from_settings_value(settings: &serde_json::Value) -> Result<Self> {
        let better_auth = settings
            .get("better_auth")
            .ok_or_else(|| Error::Message("better_auth settings not configured".to_string()))?;

        Ok(serde_json::from_value(better_auth.clone())?)
    }
}

fn default_better_auth_base_path() -> String {
    "/api/auth".to_string()
}

#[cfg(test)]
mod tests {
    use super::BetterAuthSettings;
    use serde_json::json;
    use std::collections::BTreeMap;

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
