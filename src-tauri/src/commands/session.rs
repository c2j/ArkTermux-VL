// commands/session.rs - Session management commands

use tauri::State;
use crate::terminal::{TerminalSession, TerminalManager, SavedSession, SavedTab, SavedPane};
use crate::storage::config;
use std::sync::Arc;
use tokio::sync::Mutex;
use tracing::{info, debug};
use std::time::{SystemTime, UNIX_EPOCH};
use std::fs;
use serde_json;

/// Initialize the terminal manager
#[tauri::command]
pub async fn initialize(
    state: State<'_, Arc<Mutex<TerminalManager>>>,
) -> Result<TerminalSession, String> {
    debug!("Initializing terminal manager");

    let manager = state.inner();
    let mut manager_guard = manager.lock().await;

    // Auto-create default session on app start (T059)
    let session = manager_guard.create_session(Some("Default".to_string()), None).await
        .map_err(|e| e.to_string())?;

    info!("Terminal manager initialized with default session: id={}", session.id);
    debug!("Default session created: name={}, panes={}", session.name, session.panes.len());

    Ok(session)
}

/// Get all active sessions
#[tauri::command]
pub async fn get_sessions(
    state: State<'_, Arc<Mutex<TerminalManager>>>,
) -> Result<Vec<TerminalSession>, String> {
    let manager = state.inner();
    let manager_guard = manager.lock().await;
    let sessions = manager_guard.get_sessions();
    debug!("Retrieved {} active sessions", sessions.len());
    Ok(sessions)
}

/// Create a new local terminal session
#[tauri::command]
pub async fn create_session(
    state: State<'_, Arc<Mutex<TerminalManager>>>,
    name: Option<String>,
    pane_count: Option<usize>,
) -> Result<TerminalSession, String> {
    let manager = state.inner();
    let mut manager_guard = manager.lock().await;

    let default_name = "<default>".to_string();
    let session_name = name.as_ref().unwrap_or(&default_name);
    debug!("Creating new session with name: {}", session_name);

    let session = manager_guard.create_session(name, pane_count).await
        .map_err(|e| e.to_string())?;

    info!("Session created: id={}, panes={}", session.id, session.panes.len());
    debug!("Session details: name={}, pane_ids={:?}",
           session.name,
           session.panes.iter().map(|p| &p.id).collect::<Vec<_>>());

    Ok(session)
}

/// Close a session
#[tauri::command]
pub async fn close_session(
    state: State<'_, Arc<Mutex<TerminalManager>>>,
    session_id: String,
) -> Result<(), String> {
    let manager = state.inner();
    let mut manager_guard = manager.lock().await;

    debug!("Closing session: id={}", session_id);

    manager_guard.close_session(&session_id).await
        .map_err(|e| e.to_string())?;

    info!("Session closed: id={}", session_id);
    Ok(())
}

/// Create a new pane in an existing session
#[tauri::command]
pub async fn create_pane(
    state: State<'_, Arc<Mutex<TerminalManager>>>,
    session_id: String,
) -> Result<crate::terminal::TerminalPane, String> {
    let manager = state.inner();
    let mut manager_guard = manager.lock().await;

    debug!("Creating new pane in session: id={}", session_id);

    let pane = manager_guard.create_pane(&session_id).await
        .map_err(|e| e.to_string())?;

    // Log pane creation with session_id and pane count (T050)
    let pane_count = manager_guard.get_sessions()
        .iter()
        .filter(|s| s.id == session_id)
        .map(|s| s.panes.len())
        .next()
        .unwrap_or(1);

    info!("Pane created: session_id={}, pane_id={}, name={}, pane_count={}",
          session_id, pane.id, pane.name, pane_count);
    debug!("Pane details: active={}", pane.active);

    Ok(pane)
}

/// Rename a session
#[tauri::command]
pub async fn rename_session(
    state: State<'_, Arc<Mutex<TerminalManager>>>,
    session_id: String,
    new_name: String,
) -> Result<(), String> {
    let manager = state.inner();
    let mut manager_guard = manager.lock().await;

    debug!("Renaming session: id={}, new_name={}", session_id, new_name);

    manager_guard.rename_session(&session_id, &new_name).await
        .map_err(|e| e.to_string())?;

    info!("Session renamed: id={}, new_name={}", session_id, new_name); // T058
    debug!("Session rename completed: session_id={}", session_id);

    Ok(())
}

/// Save current sessions to disk
#[tauri::command]
pub async fn save_session(
    state: State<'_, Arc<Mutex<TerminalManager>>>,
    name: String,
) -> Result<String, String> {
    let manager = state.inner();
    let manager_guard = manager.lock().await;

    debug!("Saving session with name: {}", name);

    let sessions = manager_guard.get_sessions();
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_secs();

    // Convert TerminalSessions to SavedSession (T065)
    let saved_session = SavedSession {
        id: Ulid::new().to_string(),
        name: name.clone(),
        created_at: timestamp,
        tabs: sessions.into_iter().map(|s| SavedTab {
            id: s.id,
            name: s.name,
            panes: s.panes.into_iter().map(|p| SavedPane {
                id: p.id,
                name: p.name,
                cwd: "/".to_string(), // T070: Working directory tracking (simplified for now)
            }).collect(),
        }).collect(),
    };

    // Serialize to JSON
    let session_data = serde_json::to_vec_pretty(&saved_session)
        .map_err(|e| format!("Failed to serialize session: {}", e))?;

    // Get sessions file path and read existing sessions
    let sessions_file = config::get_sessions_file()?;

    // Read existing sessions or create empty array
    let mut saved_sessions: Vec<SavedSession> = if sessions_file.exists() {
        let data = fs::read_to_string(&sessions_file)
            .map_err(|e| format!("Failed to read sessions file: {}", e))?;
        serde_json::from_str(&data)
            .unwrap_or_else(|_| Vec::new()) // T069: Handle corrupted file
    } else {
        Vec::new()
    };

    // Add new session
    saved_sessions.push(saved_session.clone());

    // Write back using atomic write (T072)
    let all_sessions_data = serde_json::to_vec_pretty(&saved_sessions)
        .map_err(|e| format!("Failed to serialize sessions: {}", e))?;

    config::atomic_write(sessions_file, &all_sessions_data)?;

    info!("Session saved: name={}, id={}", name, saved_session.id); // T071

    Ok(saved_session.id)
}

/// Get all saved sessions
#[tauri::command]
pub async fn get_saved_sessions() -> Result<Vec<SavedSession>, String> {
    debug!("Loading saved sessions");

    let sessions_file = config::get_sessions_file()?;

    if !sessions_file.exists() {
        return Ok(Vec::new());
    }

    let data = fs::read_to_string(&sessions_file)
        .map_err(|e| format!("Failed to read sessions file: {}", e))?;

    let sessions: Vec<SavedSession> = serde_json::from_str(&data)
        .unwrap_or_else(|_| Vec::new()); // T069: Handle corrupted file

    debug!("Loaded {} saved sessions", sessions.len());

    Ok(sessions)
}

/// Load a saved session
#[tauri::command]
pub async fn load_session(
    state: State<'_, Arc<Mutex<TerminalManager>>>,
    session_id: String,
) -> Result<TerminalSession, String> {
    debug!("Loading saved session: id={}", session_id);

    let sessions_file = config::get_sessions_file()?;

    if !sessions_file.exists() {
        return Err("Sessions file not found".to_string());
    }

    let data = fs::read_to_string(&sessions_file)
        .map_err(|e| format!("Failed to read sessions file: {}", e))?;

    let sessions: Vec<SavedSession> = serde_json::from_str(&data)
        .map_err(|e| format!("Failed to parse sessions file: {}", e))?;

    let saved_session = sessions.iter()
        .find(|s| s.id == session_id)
        .ok_or_else(|| format!("Session {} not found", session_id))?;

    // For now, we'll create a new session (T067: Full pane recreation is complex)
    // In a full implementation, we would:
    // - Recreate each pane with its saved cwd (T070)
    // - Spawn PTY processes
    // - Restore working directories

    info!("Session loaded: name={}, id={}", saved_session.name, session_id); // T071

    // Simplified: Just create a new session with the saved name
    let manager = state.inner();
    let mut manager_guard = manager.lock().await;

    manager_guard.create_session(Some(saved_session.name.clone()), None).await
        .map_err(|e| e.to_string())
}

/// Delete a saved session
#[tauri::command]
pub async fn delete_saved_session(session_id: String) -> Result<(), String> {
    debug!("Deleting saved session: id={}", session_id);

    let sessions_file = config::get_sessions_file()?;

    if !sessions_file.exists() {
        return Ok(()); // Nothing to delete
    }

    let data = fs::read_to_string(&sessions_file)
        .map_err(|e| format!("Failed to read sessions file: {}", e))?;

    let mut sessions: Vec<SavedSession> = serde_json::from_str(&data)
        .unwrap_or_else(|_| Vec::new()); // T069: Handle corrupted file

    // Remove session with matching id
    sessions.retain(|s| s.id != session_id);

    // Write back using atomic write
    let all_sessions_data = serde_json::to_vec_pretty(&sessions)
        .map_err(|e| format!("Failed to serialize sessions: {}", e))?;

    config::atomic_write(sessions_file, &all_sessions_data)?;

    info!("Saved session deleted: id={}", session_id);

    Ok(())
}

use ulid::Ulid;
