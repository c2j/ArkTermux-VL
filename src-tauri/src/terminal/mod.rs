// terminal/mod.rs - Terminal core logic module

pub mod manager;
pub mod pty;
pub mod ssh;

use serde::{Deserialize, Serialize};
use thiserror::Error;

// Re-exports
pub use manager::{TerminalManager, TerminalEvent};
pub use pty::{PtyProcess, LocalPTY, Signal};

/// Errors that can occur in terminal operations
#[derive(Error, Debug)]
pub enum PtyError {
    #[error("Failed to spawn PTY: {0}")]
    SpawnFailed(String),

    #[error("PTY read error: {0}")]
    ReadError(String),

    #[error("PTY write error: {0}")]
    WriteError(String),

    #[error("PTY not running")]
    NotRunning,

    #[error("PTY already exited with code {0}")]
    AlreadyExited(i32),

    #[error("Session not found: {0}")]
    SessionNotFound(String),

    #[error("Pane not found: {0}")]
    PaneNotFound(String),

    #[error("Pane limit reached (max 4 per session)")]
    PaneLimitReached,

    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),
}

/// Session-related errors
#[derive(Error, Debug)]
pub enum SessionError {
    #[error("Session {0} not found")]
    NotFound(String),

    #[error("Pane limit reached (max 4 per session)")]
    PaneLimitReached,

    #[error("Invalid session ID")]
    InvalidId,

    #[error("Session already exists: {0}")]
    AlreadyExists(String),
}

// Core entities will be defined here as we progress
// For now, placeholder structs to allow compilation

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TerminalSession {
    pub id: String,
    pub name: String,
    pub panes: Vec<TerminalPane>,
    pub is_remote: bool,
    pub remote_host: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TerminalPane {
    pub id: String,
    pub name: String,
    pub active: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommandBlock {
    pub id: String,
    pub command: String,
    pub output: Vec<String>,
    pub status: CommandStatus,
    pub timestamp: u64,
    pub exit_code: Option<i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum CommandStatus {
    Success,
    Error,
    Running,
    Pending,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TerminalSettings {
    pub font_size: u8,
    pub font_family: String,
    pub cursor_style: CursorStyle,
    pub cursor_blink: bool,
    pub scrollback: usize,
    pub bell_sound: bool,
    pub copy_on_select: bool,
    pub word_wrap: bool,
    pub ligatures: bool,
    pub opacity: u8,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum CursorStyle {
    Block,
    Underline,
    Bar,
}

impl Default for TerminalSettings {
    fn default() -> Self {
        Self {
            font_size: 14,
            font_family: "JetBrains Mono, monospace".to_string(),
            cursor_style: CursorStyle::Block,
            cursor_blink: true,
            scrollback: 10_000,
            bell_sound: false,
            copy_on_select: false,
            word_wrap: false,
            ligatures: true,
            opacity: 100,
        }
    }
}

// Session persistence entities (T063)

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SavedSession {
    pub id: String,
    pub name: String,
    pub created_at: u64,
    pub tabs: Vec<SavedTab>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SavedTab {
    pub id: String,
    pub name: String,
    pub panes: Vec<SavedPane>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SavedPane {
    pub id: String,
    pub name: String,
    pub cwd: String,
}

// SSH-related entities (T077)

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SSHConnectionConfig {
    pub host: String,
    pub port: u16,
    pub username: String,
    pub auth_type: SSHAuthType,
    pub password: Option<String>,
    pub private_key_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SSHAuthType {
    Password,
    PrivateKey,
    Agent,
}
