// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::Manager;
use tracing::{info, error};

mod commands;
mod terminal;
mod storage;

use terminal::manager::{TerminalManager, TerminalEvent};
use std::sync::Arc;
use tokio::sync::Mutex;

#[tokio::main]
async fn main() {
    // Initialize tracing
    tracing_subscriber::fmt()
        .with_max_level(tracing::Level::INFO)
        .with_target(false)
        .init();

    info!("ArkTermux starting...");

    // Create terminal manager
    let manager = Arc::new(Mutex::new(TerminalManager::new()));

    // Subscribe to terminal events BEFORE moving manager
    let event_tx = {
        let manager_guard = manager.lock().await;
        manager_guard.event_sender().clone()
    };
    let mut event_rx = event_tx.subscribe();

    tauri::Builder::default()
        .setup(move |app| {
            // Spawn event forwarding task
            let app_handle = app.handle();
            tokio::spawn(async move {
                loop {
                    match event_rx.recv().await {
                        Ok(event) => {
                            match event {
                                TerminalEvent::Output { session_id, pane_id, data, timestamp } => {
                                    // Emit terminal:output event to frontend
                                    let payload = serde_json::json!({
                                        "sessionId": session_id,
                                        "paneId": pane_id,
                                        "data": data,
                                        "timestamp": timestamp,
                                    });
                                    info!("[EVENT_FORWARD] Forwarding terminal output event: session={}, pane={}, data_len={}, timestamp={}",
                                        session_id, pane_id, data.len(), timestamp);

                                    // Log preview of output data (use char-boundary-safe truncation)
                                    let preview = if data.chars().count() > 30 {
                                        data.chars().take(30).collect::<String>() + "..."
                                    } else {
                                        data.clone()
                                    };
                                    info!("[EVENT_FORWARD] Output data preview: {:?}", preview);

                                    let emit_result = app_handle.emit_all("terminal:output", payload);
                                    match emit_result {
                                        Ok(_) => info!("[EVENT_FORWARD] Terminal output event forwarded successfully"),
                                        Err(e) => error!("[EVENT_FORWARD] Failed to forward terminal output event: {}", e),
                                    }
                                }
                                TerminalEvent::Exit { session_id, pane_id, exit_code, timestamp } => {
                                    // Emit terminal:exit event to frontend
                                    let payload = serde_json::json!({
                                        "sessionId": session_id,
                                        "paneId": pane_id,
                                        "exitCode": exit_code,
                                        "timestamp": timestamp,
                                    });
                                    let _ = app_handle.emit_all("terminal:exit", payload);
                                }
                            }
                        }
                        Err(e) => {
                            eprintln!("Event receiver error: {}", e);
                            break;
                        }
                    }
                }
            });

            info!("Tauri setup complete");
            Ok(())
        })
        .manage(manager)
        .invoke_handler(tauri::generate_handler![
            commands::initialize,
            commands::get_sessions,
            commands::create_session,
            commands::close_session,
            commands::rename_session,
            commands::create_pane,
            commands::send_input,
            commands::send_interrupt,
            commands::resize_pane,
            commands::close_pane,
            commands::save_session,
            commands::get_saved_sessions,
            commands::load_session,
            commands::delete_saved_session,
            commands::connect_ssh,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
