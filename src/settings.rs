use loco_rs::{app::AppContext, Error, Result};
use serde::{Deserialize, Deserializer, Serialize};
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
    #[serde(deserialize_with = "deserialize_string")]
    pub secret: String,
    #[serde(deserialize_with = "deserialize_string")]
    pub base_url: String,
    #[serde(default = "default_better_auth_base_path")]
    #[serde(deserialize_with = "deserialize_string")]
    pub base_path: String,
    #[serde(default)]
    pub security: BetterAuthSecuritySettings,
    #[serde(default, deserialize_with = "deserialize_string_map")]
    pub extra: BTreeMap<String, String>,
    #[serde(default)]
    pub passkey: PasskeySettings,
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

fn default_passkey_rp_id() -> String { "localhost".to_string() }
fn default_passkey_rp_name() -> String { "Better TODO".to_string() }
fn default_passkey_origin() -> String { "http://localhost:3000".to_string() }
fn default_passkey_challenge_ttl_secs() -> i64 { 300 }

#[derive(Debug, Clone, Deserialize, Serialize, PartialEq, Eq)]
pub struct PasskeySettings {
    #[serde(default = "default_passkey_rp_id", deserialize_with = "deserialize_string")]
    pub rp_id: String,
    #[serde(default = "default_passkey_rp_name", deserialize_with = "deserialize_string")]
    pub rp_name: String,
    #[serde(default = "default_passkey_origin", deserialize_with = "deserialize_string")]
    pub origin: String,
    #[serde(default = "default_passkey_challenge_ttl_secs")]
    pub challenge_ttl_secs: i64,
    #[serde(default)]
    pub allow_insecure_unverified_assertion: bool,
}

impl Default for PasskeySettings {
    fn default() -> Self {
        Self {
            rp_id: default_passkey_rp_id(),
            rp_name: default_passkey_rp_name(),
            origin: default_passkey_origin(),
            challenge_ttl_secs: default_passkey_challenge_ttl_secs(),
            allow_insecure_unverified_assertion: false,
        }
    }
}

#[derive(Debug, Clone, Deserialize, Serialize, PartialEq, Eq)]
pub struct BetterAuthSecuritySettings {
    #[serde(default)]
    #[serde(deserialize_with = "deserialize_string")]
    pub trusted_origins_csv: String,
    #[serde(default)]
    #[serde(deserialize_with = "deserialize_string")]
    pub cors_allowed_origins_csv: String,
    #[serde(default = "default_true")]
    pub csrf_enabled: bool,
    #[serde(default = "default_true")]
    pub cors_enabled: bool,
    #[serde(default = "default_true")]
    pub cors_allow_credentials: bool,
    #[serde(default = "default_true")]
    pub body_limit_enabled: bool,
    #[serde(default = "default_body_limit_bytes")]
    pub body_limit_bytes: usize,
    #[serde(default = "default_password_min_length")]
    pub password_min_length: usize,
    #[serde(default = "default_session_expires_hours")]
    pub session_expires_hours: i64,
    #[serde(default = "default_session_update_age_hours")]
    pub session_update_age_hours: i64,
    #[serde(default)]
    pub cookie_secure: bool,
    #[serde(default = "default_true")]
    pub cookie_http_only: bool,
    #[serde(default = "default_cookie_same_site")]
    #[serde(deserialize_with = "deserialize_string")]
    pub cookie_same_site: String,
    #[serde(default = "default_true")]
    pub rate_limit_enabled: bool,
    #[serde(default = "default_rate_limit_window_seconds")]
    pub rate_limit_window_seconds: u64,
    #[serde(default = "default_rate_limit_max_requests")]
    pub rate_limit_max_requests: u32,
    #[serde(default = "default_sign_in_window_seconds")]
    pub sign_in_window_seconds: u64,
    #[serde(default = "default_sign_in_max_requests")]
    pub sign_in_max_requests: u32,
    #[serde(default = "default_sign_up_window_seconds")]
    pub sign_up_window_seconds: u64,
    #[serde(default = "default_sign_up_max_requests")]
    pub sign_up_max_requests: u32,
    #[serde(default = "default_forget_password_window_seconds")]
    pub forget_password_window_seconds: u64,
    #[serde(default = "default_forget_password_max_requests")]
    pub forget_password_max_requests: u32,
}

impl BetterAuthSecuritySettings {
    pub fn trusted_origins(&self) -> Vec<String> {
        split_csv(&self.trusted_origins_csv)
    }

    pub fn cors_allowed_origins(&self) -> Vec<String> {
        let allowed = split_csv(&self.cors_allowed_origins_csv);
        if allowed.is_empty() {
            self.trusted_origins()
        } else {
            allowed
        }
    }
}

impl Default for BetterAuthSecuritySettings {
    fn default() -> Self {
        Self {
            trusted_origins_csv: String::new(),
            cors_allowed_origins_csv: String::new(),
            csrf_enabled: true,
            cors_enabled: true,
            cors_allow_credentials: true,
            body_limit_enabled: true,
            body_limit_bytes: default_body_limit_bytes(),
            password_min_length: default_password_min_length(),
            session_expires_hours: default_session_expires_hours(),
            session_update_age_hours: default_session_update_age_hours(),
            cookie_secure: false,
            cookie_http_only: true,
            cookie_same_site: default_cookie_same_site(),
            rate_limit_enabled: true,
            rate_limit_window_seconds: default_rate_limit_window_seconds(),
            rate_limit_max_requests: default_rate_limit_max_requests(),
            sign_in_window_seconds: default_sign_in_window_seconds(),
            sign_in_max_requests: default_sign_in_max_requests(),
            sign_up_window_seconds: default_sign_up_window_seconds(),
            sign_up_max_requests: default_sign_up_max_requests(),
            forget_password_window_seconds: default_forget_password_window_seconds(),
            forget_password_max_requests: default_forget_password_max_requests(),
        }
    }
}

fn split_csv(value: &str) -> Vec<String> {
    value
        .split(',')
        .map(str::trim)
        .filter(|item| !item.is_empty())
        .map(ToOwned::to_owned)
        .collect()
}

fn deserialize_string<'de, D>(deserializer: D) -> std::result::Result<String, D::Error>
where
    D: Deserializer<'de>,
{
    Ok(Option::<String>::deserialize(deserializer)?.unwrap_or_default())
}

fn deserialize_string_map<'de, D>(
    deserializer: D,
) -> std::result::Result<BTreeMap<String, String>, D::Error>
where
    D: Deserializer<'de>,
{
    let raw =
        Option::<BTreeMap<String, Option<String>>>::deserialize(deserializer)?.unwrap_or_default();
    Ok(raw
        .into_iter()
        .map(|(key, value)| (key, value.unwrap_or_default()))
        .collect())
}

fn default_true() -> bool {
    true
}

fn default_body_limit_bytes() -> usize {
    512 * 1024
}

fn default_password_min_length() -> usize {
    8
}

fn default_session_expires_hours() -> i64 {
    24 * 7
}

fn default_session_update_age_hours() -> i64 {
    24
}

fn default_cookie_same_site() -> String {
    "Lax".to_string()
}

fn default_rate_limit_window_seconds() -> u64 {
    60
}

fn default_rate_limit_max_requests() -> u32 {
    100
}

fn default_sign_in_window_seconds() -> u64 {
    60
}

fn default_sign_in_max_requests() -> u32 {
    10
}

fn default_sign_up_window_seconds() -> u64 {
    60
}

fn default_sign_up_max_requests() -> u32 {
    5
}

fn default_forget_password_window_seconds() -> u64 {
    300
}

fn default_forget_password_max_requests() -> u32 {
    3
}

#[cfg(test)]
mod tests {
    use super::{AppSettings, BetterAuthSecuritySettings, BetterAuthSettings, PasskeySettings};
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
        assert_eq!(
            parsed.better_auth.security,
            BetterAuthSecuritySettings::default()
        );
    }

    #[test]
    fn parses_better_auth_settings() {
        let settings = json!({
            "better_auth": {
                "secret": "secret-value",
                "base_url": "http://localhost:5150",
                "base_path": "/api/auth",
                "security": {
                    "trusted_origins_csv": "http://localhost:3000,https://app.example.com",
                    "cors_allowed_origins_csv": "https://app.example.com",
                    "cookie_secure": true
                },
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
                security: BetterAuthSecuritySettings {
                    trusted_origins_csv: "http://localhost:3000,https://app.example.com"
                        .to_string(),
                    cors_allowed_origins_csv: "https://app.example.com".to_string(),
                    cookie_secure: true,
                    ..BetterAuthSecuritySettings::default()
                },
                extra,
                passkey: PasskeySettings::default(),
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
        assert_eq!(parsed.security, BetterAuthSecuritySettings::default());
        assert!(parsed.extra.is_empty());
    }

    #[test]
    fn parses_passkey_settings() {
        let settings = json!({
            "better_auth": {
                "secret": "secret-value",
                "base_url": "http://localhost:5150",
                "passkey": {
                    "rp_id": "example.com",
                    "rp_name": "My App",
                    "origin": "https://example.com",
                    "challenge_ttl_secs": 600,
                    "allow_insecure_unverified_assertion": false
                }
            }
        });

        let parsed = AppSettings::from_settings_value(&settings).unwrap();
        let pk = &parsed.better_auth.passkey;
        assert_eq!(pk.rp_id, "example.com");
        assert_eq!(pk.rp_name, "My App");
        assert_eq!(pk.origin, "https://example.com");
        assert_eq!(pk.challenge_ttl_secs, 600);
        assert!(!pk.allow_insecure_unverified_assertion);
    }

    #[test]
    fn passkey_settings_defaults_when_omitted() {
        let settings = json!({
            "better_auth": {
                "secret": "secret-value",
                "base_url": "http://localhost:5150"
            }
        });

        let parsed = AppSettings::from_settings_value(&settings).unwrap();
        let pk = &parsed.better_auth.passkey;
        assert_eq!(pk.rp_id, "localhost");
        assert_eq!(pk.rp_name, "Better TODO");
        assert_eq!(pk.origin, "http://localhost:3000");
        assert_eq!(pk.challenge_ttl_secs, 300);
        assert!(!pk.allow_insecure_unverified_assertion);
    }

    #[test]
    fn splits_security_csv_values() {
        let security = BetterAuthSecuritySettings {
            trusted_origins_csv: " http://localhost:3000 , https://app.example.com ".to_string(),
            cors_allowed_origins_csv: String::new(),
            ..BetterAuthSecuritySettings::default()
        };

        assert_eq!(
            security.trusted_origins(),
            vec![
                "http://localhost:3000".to_string(),
                "https://app.example.com".to_string()
            ]
        );
        assert_eq!(security.cors_allowed_origins(), security.trusted_origins());
    }
}
