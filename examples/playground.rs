use better_server::app::App;
use better_server::settings::AppSettings;
#[allow(unused_imports)]
use loco_rs::{cli::playground, prelude::*};

#[tokio::main]
async fn main() -> loco_rs::Result<()> {
    let ctx = playground::<App>().await?;

    let settings = AppSettings::from_context(&ctx).unwrap();
    println!("DEBUG: BETTER_AUTH_SECRET length: {}", settings.better_auth.secret.len());
    println!("DEBUG: BETTER_AUTH_SECRET value: {}", settings.better_auth.secret);

    Ok(())
}
