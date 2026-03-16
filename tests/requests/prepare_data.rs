use serde_json::{json, Value};

pub const TEST_NAME: &str = "Test User";
pub const TEST_EMAIL: &str = "todo-auth@example.com";
pub const TEST_PASSWORD: &str = "Password123!";
pub const TODO_TITLE: &str = "Write integration tests";
pub const UPDATED_TODO_TITLE: &str = "Integration tests are passing";

pub fn sign_up_payload() -> Value {
    json!({
        "name": TEST_NAME,
        "email": TEST_EMAIL,
        "password": TEST_PASSWORD,
    })
}

pub fn sign_in_payload() -> Value {
    json!({
        "email": TEST_EMAIL,
        "password": TEST_PASSWORD,
    })
}

pub fn todo_payload() -> Value {
    json!({
        "title": TODO_TITLE,
        "completed": false,
    })
}

pub fn updated_todo_payload() -> Value {
    json!({
        "title": UPDATED_TODO_TITLE,
        "completed": true,
    })
}
