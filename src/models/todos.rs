use loco_rs::prelude::*;
use serde::{Deserialize, Serialize};
use validator::Validate;

pub use super::_entities::todos::{self, ActiveModel, Entity, Model};

#[derive(Debug, Validate, Deserialize, Serialize)]
pub struct Validator {
    #[validate(length(min = 1, message = "Title is required."))]
    pub title: String,
}

impl Validatable for ActiveModel {
    fn validator(&self) -> Box<dyn Validate> {
        Box::new(Validator {
            title: self.title.as_ref().to_owned(),
        })
    }
}

#[async_trait::async_trait]
impl ActiveModelBehavior for ActiveModel {
    async fn before_save<C>(self, _db: &C, _insert: bool) -> Result<Self, DbErr>
    where
        C: ConnectionTrait,
    {
        self.validate()?;
        Ok(self)
    }
}
