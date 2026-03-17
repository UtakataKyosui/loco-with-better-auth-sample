use better_server::app::App;
use loco_rs::testing::prelude::*;
use serde_json::Value;
use serial_test::serial;

use super::prepare_data;

fn auth_request_config() -> RequestConfig {
    RequestConfigBuilder::new().save_cookies(true).build()
}

#[tokio::test]
#[serial]
async fn can_sign_up_sign_in_and_sign_out_with_email_password() {
    request_config_with_create_db::<App, _, _>(auth_request_config(), |request, _ctx| async move {
        let sign_up_response = request
            .post("/api/auth/sign-up/email")
            .json(&prepare_data::sign_up_payload())
            .await;
        assert_eq!(sign_up_response.status_code(), 200);
        let sign_up_body = sign_up_response.json::<Value>();
        assert_eq!(sign_up_body["user"]["email"], prepare_data::TEST_EMAIL);
        assert!(sign_up_body["token"].as_str().is_some());

        let session_response = request.get("/api/auth/get-session").await;
        assert_eq!(session_response.status_code(), 200);
        let session_body = session_response.json::<Value>();
        assert_eq!(session_body["user"]["email"], prepare_data::TEST_EMAIL);

        let sign_out_response = request.post("/api/auth/sign-out").await;
        assert_eq!(sign_out_response.status_code(), 200);
        let sign_out_body = sign_out_response.json::<Value>();
        assert_eq!(sign_out_body["success"], true);

        let after_logout = request.get("/api/auth/get-session").await;
        assert_eq!(after_logout.status_code(), 401);

        let sign_in_response = request
            .post("/api/auth/sign-in/email")
            .json(&prepare_data::sign_in_payload())
            .await;
        assert_eq!(sign_in_response.status_code(), 200);
        let sign_in_body = sign_in_response.json::<Value>();
        assert_eq!(sign_in_body["user"]["email"], prepare_data::TEST_EMAIL);
        assert_eq!(sign_in_body["redirect"], false);
        assert!(sign_in_body["token"].as_str().is_some());

        let after_sign_in = request.get("/api/auth/get-session").await;
        assert_eq!(after_sign_in.status_code(), 200);
        let after_sign_in_body = after_sign_in.json::<Value>();
        assert_eq!(
            after_sign_in_body["user"]["email"],
            prepare_data::TEST_EMAIL
        );
    })
    .await;
}

#[tokio::test]
#[serial]
async fn todo_crud_is_rejected_without_authentication() {
    request_config_with_create_db::<App, _, _>(
        RequestConfig::default(),
        |request, _ctx| async move {
            let list_response = request.get("/api/todos").await;
            assert_eq!(list_response.status_code(), 401);

            let create_response = request
                .post("/api/todos")
                .json(&prepare_data::todo_payload())
                .await;
            assert_eq!(create_response.status_code(), 401);

            let get_one_response = request.get("/api/todos/1").await;
            assert_eq!(get_one_response.status_code(), 401);

            let update_response = request
                .put("/api/todos/1")
                .json(&prepare_data::updated_todo_payload())
                .await;
            assert_eq!(update_response.status_code(), 401);

            let patch_response = request
                .patch("/api/todos/1")
                .json(&prepare_data::updated_todo_payload())
                .await;
            assert_eq!(patch_response.status_code(), 401);

            let delete_response = request.delete("/api/todos/1").await;
            assert_eq!(delete_response.status_code(), 401);
        },
    )
    .await;
}

#[tokio::test]
#[serial]
async fn todo_crud_works_after_authentication() {
    request_config_with_create_db::<App, _, _>(auth_request_config(), |request, _ctx| async move {
        let sign_up_response = request
            .post("/api/auth/sign-up/email")
            .json(&prepare_data::sign_up_payload())
            .await;
        assert_eq!(sign_up_response.status_code(), 200);

        let create_response = request
            .post("/api/todos")
            .json(&prepare_data::todo_payload())
            .await;
        assert_eq!(create_response.status_code(), 200);
        let created_todo = create_response.json::<Value>();
        let todo_id = created_todo["id"].as_i64().expect("todo id");
        assert_eq!(created_todo["title"], prepare_data::TODO_TITLE);
        assert_eq!(created_todo["completed"], false);

        let list_response = request.get("/api/todos").await;
        assert_eq!(list_response.status_code(), 200);
        let listed_todos = list_response.json::<Value>();
        assert_eq!(listed_todos.as_array().map(Vec::len), Some(1));
        assert_eq!(listed_todos[0]["id"].as_i64(), Some(todo_id));

        let get_one_response = request.get(&format!("/api/todos/{todo_id}")).await;
        assert_eq!(get_one_response.status_code(), 200);
        let fetched_todo = get_one_response.json::<Value>();
        assert_eq!(fetched_todo["title"], prepare_data::TODO_TITLE);

        let update_response = request
            .put(&format!("/api/todos/{todo_id}"))
            .json(&prepare_data::updated_todo_payload())
            .await;
        assert_eq!(update_response.status_code(), 200);
        let updated_todo = update_response.json::<Value>();
        assert_eq!(updated_todo["title"], prepare_data::UPDATED_TODO_TITLE);
        assert_eq!(updated_todo["completed"], true);

        let delete_response = request.delete(&format!("/api/todos/{todo_id}")).await;
        assert_eq!(delete_response.status_code(), 200);

        let final_list_response = request.get("/api/todos").await;
        assert_eq!(final_list_response.status_code(), 200);
        let final_list = final_list_response.json::<Value>();
        assert_eq!(final_list.as_array().map(Vec::len), Some(0));
    })
    .await;
}

#[tokio::test]
#[serial]
async fn passkey_register_options_requires_authentication() {
    request_config_with_create_db::<App, _, _>(
        RequestConfig::default(),
        |request, _ctx| async move {
            // Without a session, register options should return 401
            let response = request
                .get("/api/auth/passkey/generate-register-options")
                .await;
            assert_eq!(response.status_code(), 401);
        },
    )
    .await;
}

#[tokio::test]
#[serial]
async fn passkey_authenticate_options_is_public() {
    request_config_with_create_db::<App, _, _>(
        RequestConfig::default(),
        |request, _ctx| async move {
            // Without a session, authenticate options should still return 200
            let response = request
                .post("/api/auth/passkey/generate-authenticate-options")
                .await;
            assert_eq!(response.status_code(), 200);
        },
    )
    .await;
}

#[tokio::test]
#[serial]
async fn passkey_register_options_returns_challenge_when_authenticated() {
    request_config_with_create_db::<App, _, _>(
        auth_request_config(),
        |request, _ctx| async move {
            // Sign up first
            let sign_up = request
                .post("/api/auth/sign-up/email")
                .json(&prepare_data::sign_up_payload())
                .await;
            assert_eq!(sign_up.status_code(), 200);

            // Register options should return challenge JSON
            let response = request
                .get("/api/auth/passkey/generate-register-options")
                .await;
            assert_eq!(response.status_code(), 200);
            let body = response.json::<serde_json::Value>();
            assert!(body.get("challenge").is_some(), "response should contain challenge");
            assert!(body.get("rp").is_some(), "response should contain rp");
        },
    )
    .await;
}
