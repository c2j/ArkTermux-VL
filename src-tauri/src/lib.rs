// lib.rs - Tauri command registration and setup

use tauri::State;

mod commands;
mod terminal;
mod storage;

use terminal::manager::TerminalManager;

#[tokio::main]
async fn main() {
    // Terminal manager will be initialized here
}

// Commands will be registered with invoke_handler
// For now, this is a placeholder that will be expanded in Phase 2
