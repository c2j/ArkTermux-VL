// commands/terminal.rs - Terminal I/O commands

use crate::terminal::manager::TerminalManager;
use std::sync::Arc;
use tauri::State;
use tokio::sync::Mutex;

/// Send user input to a PTY
#[tauri::command]
pub async fn send_input(
    state: State<'_, Arc<Mutex<TerminalManager>>>,
    session_id: String,
    pane_id: String,
    input: String,
) -> Result<(), String> {
    tracing::info!(
        "[COMMAND] send_input called: session={}, pane={}, input={:?}",
        session_id,
        pane_id,
        input
    );

    // Log input analysis
    let input_len = input.len();
    let input_preview = if input.len() > 20 {
        format!("{}...", &input[..20])
    } else {
        input.clone()
    };

    tracing::info!(
        "[COMMAND] Input analysis: length={}, preview={:?}",
        input_len,
        input_preview
    );

    // Special character detection
    if input == "\r" {
        tracing::info!("[COMMAND] Detected Enter key (\\r)");
    } else if input.contains('\n') {
        tracing::info!("[COMMAND] Input contains newline character");
    } else if input.chars().all(|c| c.is_ascii_graphic() || c == ' ') {
        tracing::info!("[COMMAND] Input contains only printable ASCII characters");
    } else {
        tracing::info!("[COMMAND] Input contains special/control characters");
    }

    let manager = state.inner();
    let mut manager_guard = manager.lock().await;
    tracing::info!("[COMMAND] Acquired manager lock, calling send_input...");

    match manager_guard
        .send_input(&session_id, &pane_id, &input)
        .await
    {
        Ok(_) => {
            tracing::info!("[COMMAND] send_input completed successfully");
            tracing::info!("[COMMAND] Input should now be processed by PTY handler");

            // Add a debug echo command to verify PTY connection
            if input.trim() == "echo \"PTY_TEST\"" || input.trim() == "echo PTY_TEST" {
                tracing::info!(
                    "[COMMAND] Debug: PTY test command detected, should see output in terminal"
                );
            }

            Ok(())
        }
        Err(e) => {
            tracing::error!("[COMMAND] send_input failed: {}", e);
            Err(e.to_string())
        }
    }
}

/// Send interrupt signal (Ctrl+C)
#[tauri::command]
pub async fn send_interrupt(
    state: State<'_, Arc<Mutex<TerminalManager>>>,
    session_id: String,
    pane_id: String,
) -> Result<(), String> {
    let manager = state.inner();
    let mut manager_guard = manager.lock().await;
    manager_guard
        .send_interrupt(&session_id, &pane_id)
        .await
        .map_err(|e| e.to_string())
}

/// Resize a PTY
#[tauri::command]
pub async fn resize_pane(
    state: State<'_, Arc<Mutex<TerminalManager>>>,
    session_id: String,
    pane_id: String,
    rows: u16,
    cols: u16,
) -> Result<(), String> {
    let manager = state.inner();
    let mut manager_guard = manager.lock().await;
    manager_guard
        .resize_pane(&session_id, &pane_id, rows, cols)
        .await
        .map_err(|e| e.to_string())
}

/// Close a specific pane
#[tauri::command]
pub async fn close_pane(
    state: State<'_, Arc<Mutex<TerminalManager>>>,
    session_id: String,
    pane_id: String,
) -> Result<(), String> {
    let manager = state.inner();
    let mut manager_guard = manager.lock().await;
    manager_guard
        .close_pane(&session_id, &pane_id)
        .await
        .map_err(|e| e.to_string())
}
