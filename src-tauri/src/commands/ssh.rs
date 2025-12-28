// commands/ssh.rs - SSH connection commands

use tauri::State;
use std::sync::Arc;
use tokio::sync::Mutex;
use crate::terminal::{TerminalManager, TerminalSession, SSHConnectionConfig, ssh::SSHPTY};
use tracing::{info};

/// Connect to a remote host via SSH
#[tauri::command]
pub async fn connect_ssh(
    state: State<'_, Arc<Mutex<TerminalManager>>>,
    config: SSHConnectionConfig,
) -> Result<TerminalSession, String> {
    info!("Initiating SSH connection to {}:{}", config.host, config.port);
    
    // Connect SSH PTY (this might take time)
    // Note: This happens outside the manager lock to prevent blocking other operations
    let host = config.host.clone();
    
    // We clone config because it's consumed
    let pty = SSHPTY::connect(config).await
        .map_err(|e| format!("SSH connection failed: {}", e))?;
        
    info!("SSH connection established, creating session...");
    
    let manager = state.inner();
    let mut manager_guard = manager.lock().await;
    
    let session_name = format!("SSH: {}", host);
    
    let session = manager_guard.create_ssh_session(session_name, Box::new(pty), host)
        .await
        .map_err(|e| e.to_string())?;
        
    info!("SSH session created: id={}", session.id);
    
    Ok(session)
}
