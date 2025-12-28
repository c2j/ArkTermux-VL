// terminal/manager.rs - Terminal session and pane management

use crate::terminal::{
    LocalPTY, PtyError, PtyProcess, Signal, TerminalPane, TerminalSession, TerminalSettings,
};
use std::collections::HashMap;
use std::sync::Arc;
use std::time::{SystemTime, UNIX_EPOCH};
use tokio::sync::{broadcast, mpsc, Mutex};
use ulid::Ulid;

/// Event emitted by the terminal manager
#[derive(Debug, Clone)]
pub enum TerminalEvent {
    Output {
        session_id: String,
        pane_id: String,
        data: String,
        timestamp: u64,
    },
    Exit {
        session_id: String,
        pane_id: String,
        exit_code: i32,
        timestamp: u64,
    },
}

/// Commands that can be sent to the PTY handler task
#[derive(Debug)]
pub enum PtyCommand {
    Write { data: Vec<u8> },
    Read,
    Kill { signal: Signal },
    Resize { rows: u16, cols: u16 },
}

/// Internal pane state with PTY command channel only
pub struct TerminalPaneInternal {
    pub pane: TerminalPane,
    pub pty_cmd_tx: mpsc::UnboundedSender<PtyCommand>,
    pub cwd: std::path::PathBuf,
    pub history: Vec<CommandBlockInternal>,
    pub exit_code: Option<i32>,
}

/// Internal command block with output buffer
pub struct CommandBlockInternal {
    pub id: String,
    pub command: String,
    pub output: Vec<String>,
    pub status: CommandStatusInternal,
    pub timestamp: u64,
    pub exit_code: Option<i32>,
}

#[derive(Debug, Clone)]
pub enum CommandStatusInternal {
    Pending,
    Running,
    Success,
    Error,
}

/// Terminal manager - manages all sessions and panes
pub struct TerminalManager {
    sessions: HashMap<String, TerminalSessionInternal>,
    panes: HashMap<String, TerminalPaneInternal>,
    settings: TerminalSettings,
    event_tx: broadcast::Sender<TerminalEvent>,
}

/// Internal session tracking
struct TerminalSessionInternal {
    pub id: String,
    pub name: String,
    pub pane_ids: Vec<String>,
    pub is_remote: bool,
    pub remote_host: Option<String>,
}

impl TerminalManager {
    /// Create a new terminal manager
    pub fn new() -> Self {
        let (event_tx, _) = broadcast::channel(1000);

        Self {
            sessions: HashMap::new(),
            panes: HashMap::new(),
            settings: TerminalSettings::default(),
            event_tx,
        }
    }

    /// Get the event sender for subscribing to events
    pub fn event_sender(&self) -> broadcast::Sender<TerminalEvent> {
        self.event_tx.clone()
    }

    /// Create a new local session with one pane - completely redesigned
    pub async fn create_session(
        &mut self,
        name: Option<String>,
        pane_count: Option<usize>,
    ) -> Result<TerminalSession, PtyError> {
        let session_id = Ulid::new().to_string();
        let session_name = name.unwrap_or_else(|| format!("Session {}", self.sessions.len() + 1));
        let session_name_clone = session_name.clone();

        // Validate pane count (T049: support 1-4 panes)
        let initial_pane_count = pane_count.unwrap_or(1).max(1).min(4);

        let mut panes = Vec::new();
        let mut pane_ids = Vec::new();

        // Create initial panes
        for i in 0..initial_pane_count {
            let pane_id = Ulid::new().to_string();

            // Spawn local PTY
            let shell = super::pty::detect_shell();
            let pty = LocalPTY::spawn(&shell)?;

            // Create pane (first pane is active)
            let pane = TerminalPane {
                id: pane_id.clone(),
                name: format!("Pane {}", i + 1),
                active: (i == 0),
            };

            // Create PTY command channel for serialized access
            let (pty_cmd_tx, pty_cmd_rx) = mpsc::unbounded_channel();

            // Create simplified pane internal (no Arc<Mutex<>>)
            let pane_internal = TerminalPaneInternal {
                pane: pane.clone(),
                pty_cmd_tx: pty_cmd_tx.clone(),
                cwd: std::env::current_dir().unwrap_or_else(|_| std::path::PathBuf::from("/")),
                history: Vec::new(),
                exit_code: None,
            };

            // Store pane
            self.panes.insert(pane_id.clone(), pane_internal);
            pane_ids.push(pane_id.clone());

            // Spawn the new PTY handler task with the actual PTY
            tracing::info!(
                "Spawning PTY handler for pane {} in session {}",
                pane_id,
                session_id
            );
            Self::spawn_pty_handler(
                session_id.clone(),
                pane_id.clone(),
                Box::new(pty),
                pty_cmd_rx,
                self.event_tx.clone(),
            );

            panes.push(pane);
        }

        // Create session
        let session = TerminalSession {
            id: session_id.clone(),
            name: session_name_clone.clone(),
            panes,
            is_remote: false,
            remote_host: None,
        };

        let session_internal = TerminalSessionInternal {
            id: session_id.clone(),
            name: session_name_clone,
            pane_ids,
            is_remote: false,
            remote_host: None,
        };

        // Store session
        self.sessions.insert(session_id.clone(), session_internal);

        Ok(session)
    }

    /// Create a new SSH session with a pre-connected PTY
    pub async fn create_ssh_session(
        &mut self,
        name: String,
        pty: Box<dyn PtyProcess>,
        remote_host: String,
    ) -> Result<TerminalSession, PtyError> {
        let session_id = Ulid::new().to_string();
        let pane_id = Ulid::new().to_string();

        // Create pane
        let pane = TerminalPane {
            id: pane_id.clone(),
            name: "Pane 1".to_string(),
            active: true,
        };

        // Create PTY command channel
        let (pty_cmd_tx, pty_cmd_rx) = mpsc::unbounded_channel();

        // Create pane internal
        let pane_internal = TerminalPaneInternal {
            pane: pane.clone(),
            pty_cmd_tx: pty_cmd_tx.clone(),
            cwd: std::path::PathBuf::from(""),
            history: Vec::new(),
            exit_code: None,
        };

        self.panes.insert(pane_id.clone(), pane_internal);

        // Spawn handler
        Self::spawn_pty_handler(
            session_id.clone(),
            pane_id.clone(),
            pty,
            pty_cmd_rx,
            self.event_tx.clone(),
        );

        let session = TerminalSession {
            id: session_id.clone(),
            name: name.clone(),
            panes: vec![pane],
            is_remote: true,
            remote_host: Some(remote_host.clone()),
        };

        let session_internal = TerminalSessionInternal {
            id: session_id.clone(),
            name,
            pane_ids: vec![pane_id],
            is_remote: true,
            remote_host: Some(remote_host),
        };

        self.sessions.insert(session_id.clone(), session_internal);
        Ok(session)
    }

    /// Create a new pane in an existing session - redesigned
    pub async fn create_pane(&mut self, session_id: &str) -> Result<TerminalPane, PtyError> {
        // Validate session exists
        let session = self
            .sessions
            .get(session_id)
            .ok_or_else(|| PtyError::SessionNotFound(session_id.to_string()))?;

        // Check pane limit (T048)
        if session.pane_ids.len() >= 4 {
            return Err(PtyError::PaneLimitReached);
        }

        let pane_id = Ulid::new().to_string();
        let pane_number = session.pane_ids.len() + 1;

        // Spawn local PTY
        let shell = super::pty::detect_shell();
        let pty = LocalPTY::spawn(&shell)?;

        // Create pane
        let pane = TerminalPane {
            id: pane_id.clone(),
            name: format!("Pane {}", pane_number),
            active: false, // New panes are inactive by default
        };

        // Create PTY command channel for serialized access
        let (pty_cmd_tx, pty_cmd_rx) = mpsc::unbounded_channel();

        // Create simplified pane internal
        let pane_internal = TerminalPaneInternal {
            pane: pane.clone(),
            pty_cmd_tx: pty_cmd_tx.clone(),
            cwd: std::env::current_dir().unwrap_or_else(|_| std::path::PathBuf::from("/")),
            history: Vec::new(),
            exit_code: None,
        };

        // Get the session_id as owned String for later use
        let session_id_owned = session_id.to_string();

        // Store pane
        self.panes.insert(pane_id.clone(), pane_internal);

        // Add pane_id to session
        if let Some(session_mut) = self.sessions.get_mut(&session_id_owned) {
            session_mut.pane_ids.push(pane_id.clone());
        }

        // Spawn the new PTY handler task
        tracing::info!(
            "Spawning PTY handler for pane {} in session {}",
            pane_id,
            session_id
        );
        Self::spawn_pty_handler(
            session_id_owned,
            pane_id.clone(),
            Box::new(pty),
            pty_cmd_rx,
            self.event_tx.clone(),
        );

        Ok(pane)
    }

    /// Activate a specific pane in a session (deactivates all other panes in that session)
    pub async fn activate_pane(&mut self, session_id: &str, pane_id: &str) -> Result<(), PtyError> {
        // Validate session exists
        let session = self
            .sessions
            .get(session_id)
            .ok_or_else(|| PtyError::SessionNotFound(session_id.to_string()))?;

        let session_id_owned = session_id.to_string();

        // Verify pane exists in this session
        if !session.pane_ids.contains(&pane_id.to_string()) {
            return Err(PtyError::PaneNotFound(pane_id.to_string()));
        }

        // Deactivate all panes in this session, then activate the target pane
        for pid in &session.pane_ids {
            if let Some(pane_internal) = self.panes.get_mut(pid) {
                pane_internal.pane.active = (pid == &pane_id.to_string());
            }
        }

        Ok(())
    }

    /// Rename a session (T055)
    pub async fn rename_session(
        &mut self,
        session_id: &str,
        new_name: &str,
    ) -> Result<(), PtyError> {
        // Validate session exists
        if !self.sessions.contains_key(session_id) {
            return Err(PtyError::SessionNotFound(session_id.to_string()));
        }

        let session_id_owned = session_id.to_string();

        // Update session name
        if let Some(session_mut) = self.sessions.get_mut(&session_id_owned) {
            session_mut.name = new_name.to_string();
        }

        Ok(())
    }

    /// Spawn a dedicated PTY handler task that serializes all PTY operations
    fn spawn_pty_handler(
        session_id: String,
        pane_id: String,
        pty: Box<dyn PtyProcess>,
        mut cmd_rx: mpsc::UnboundedReceiver<PtyCommand>,
        event_tx: broadcast::Sender<TerminalEvent>,
    ) {
        // Wrap PTY in Arc for shared access within this function only
        // Since PtyProcess methods now take &self, we don't need a Mutex here!
        let pty = Arc::new(pty);

        tokio::spawn(async move {
            tracing::info!(
                "PTY handler task started for pane {} in session {}",
                pane_id,
                session_id
            );

            // Wait for shell to start
            tokio::time::sleep(std::time::Duration::from_millis(100)).await;

            // Clone Arc for the reader task
            let pty_reader = Arc::clone(&pty);
            let reader_session_id = session_id.clone();
            let reader_pane_id = pane_id.clone();
            let reader_event_tx = event_tx.clone();

            // Spawn background reader task
            tokio::spawn(async move {
                tracing::info!(
                    "[PTY_READER] PTY reader sub-task started for pane {}",
                    reader_pane_id
                );
                let mut read_count = 0;
                loop {
                    // No need to lock anymore!
                    match pty_reader.read().await {
                        Ok(data) if !data.is_empty() => {
                            read_count += 1;
                            let output = String::from_utf8_lossy(&data).to_string();
                            tracing::info!(
                                "[PTY_READER] Read #{} from pane {}: {} bytes",
                                read_count,
                                reader_pane_id,
                                data.len()
                            );

                            // Log first few characters of output for debugging
                            let preview = if output.len() > 50 {
                                format!("{}...", &output[..50])
                            } else {
                                output.clone()
                            };
                            tracing::info!("[PTY_READER] Output preview: {:?}", preview);

                            let timestamp = SystemTime::now()
                                .duration_since(UNIX_EPOCH)
                                .unwrap()
                                .as_secs();

                            let output_event = TerminalEvent::Output {
                                session_id: reader_session_id.clone(),
                                pane_id: reader_pane_id.clone(),
                                data: output.clone(),
                                timestamp,
                            };

                            if let Err(e) = reader_event_tx.send(output_event) {
                                tracing::error!(
                                    "[PTY_READER] Failed to send terminal output event: {}",
                                    e
                                );
                                break;
                            }

                            tracing::debug!(
                                "[PTY_READER] Successfully sent output event to channel"
                            );
                        }
                        Ok(_) => {
                            // No data available, continue
                        }
                        Err(e) => {
                            tracing::error!(
                                "[PTY_READER] PTY read error for pane {}: {}",
                                reader_pane_id,
                                e
                            );
                            break;
                        }
                    }
                    tokio::time::sleep(std::time::Duration::from_millis(1)).await;
                }
                tracing::info!(
                    "[PTY_READER] PTY reader sub-task stopped for pane {} (total reads: {})",
                    reader_pane_id,
                    read_count
                );
            });

            // Main command handler loop
            loop {
                match cmd_rx.recv().await {
                    Some(PtyCommand::Write { data }) => {
                        tracing::info!(
                            "[PTY_HANDLER] Received write command for pane {}: {} bytes",
                            pane_id,
                            data.len()
                        );

                        // Check if PTY is still alive before writing
                        if !pty.is_alive() {
                            tracing::error!(
                                "[PTY_HANDLER] PTY is not alive for pane {}, cannot write",
                                pane_id
                            );
                            continue;
                        }

                        tracing::debug!(
                            "[PTY_HANDLER] PTY is alive for pane {}, attempting write",
                            pane_id
                        );

                        let input_str = String::from_utf8_lossy(&data);
                        tracing::info!(
                            "[PTY_HANDLER] Writing to PTY for pane {}: {:?} ({} bytes)",
                            pane_id,
                            input_str,
                            data.len()
                        );

                        // Special logging for different input types
                        match input_str.trim() {
                            "e" => {
                                tracing::info!("[PTY_HANDLER] Detected 'e' input - testing echo")
                            }
                            "ls" => tracing::info!(
                                "[PTY_HANDLER] Detected 'ls' input - testing command execution"
                            ),
                            "pwd" => tracing::info!(
                                "[PTY_HANDLER] Detected 'pwd' input - testing working directory"
                            ),
                            "\r" => tracing::info!(
                                "[PTY_HANDLER] Detected Enter key (\\r) - executing command"
                            ),
                            _ => tracing::info!(
                                "[PTY_HANDLER] Regular input: {:?}",
                                input_str.trim()
                            ),
                        }

                        // Use a timeout to prevent indefinite blocking
                        let write_result =
                            tokio::time::timeout(std::time::Duration::from_millis(100), async {
                                pty.write(&data).await
                            })
                            .await;

                        match write_result {
                            Ok(Ok(())) => {
                                tracing::info!(
                                    "[PTY_HANDLER] PTY write successful for pane {}: {} bytes",
                                    pane_id,
                                    data.len()
                                );
                            }
                            Ok(Err(e)) => {
                                tracing::error!(
                                    "[PTY_HANDLER] PTY write error for pane {}: {}",
                                    pane_id,
                                    e
                                );
                            }
                            Err(_) => {
                                tracing::error!(
                                    "[PTY_HANDLER] PTY write timed out for pane {} after 100ms",
                                    pane_id
                                );
                            }
                        }
                    }
                    Some(PtyCommand::Read) => {
                        // Reading is handled by the background reader task
                        tracing::trace!("PTY handler received read command for pane {}", pane_id);
                    }
                    Some(PtyCommand::Kill { signal }) => {
                        tracing::info!(
                            "PTY handler received kill command for pane {}: {:?}",
                            pane_id,
                            signal
                        );
                        if let Err(e) = pty.kill(signal).await {
                            tracing::error!("PTY kill error for pane {}: {}", pane_id, e);
                        }
                        break;
                    }
                    Some(PtyCommand::Resize { rows, cols }) => {
                        tracing::info!(
                            "PTY handler received resize command for pane {}: {}x{}",
                            pane_id,
                            rows,
                            cols
                        );
                        if let Err(e) = pty.resize(rows, cols).await {
                            tracing::error!("PTY resize error for pane {}: {}", pane_id, e);
                        }
                    }
                    None => {
                        tracing::info!(
                            "PTY command channel closed for pane {}, stopping handler",
                            pane_id
                        );
                        break;
                    }
                }
            }

            tracing::info!("PTY handler stopped for pane {}", pane_id);
        });
    }

    /// Send input to a specific pane - completely lock-free approach
    pub async fn send_input(
        &mut self,
        session_id: &str,
        pane_id: &str,
        input: &str,
    ) -> Result<(), PtyError> {
        let start = std::time::Instant::now();
        tracing::info!(
            "[MANAGER] send_input called: session={}, pane={}, input={:?}",
            session_id,
            pane_id,
            input
        );

        tracing::info!("[MANAGER] Getting pane...");
        let pane = self.get_pane_mut(session_id, pane_id)?;

        // Convert string to bytes
        let data = input.as_bytes().to_vec();
        let data_preview = if input.len() > 20 {
            format!("{}...", &input[..20])
        } else {
            input.to_string()
        };

        tracing::info!(
            "[MANAGER] Converting input to bytes: length={}, preview={:?}",
            data.len(),
            data_preview
        );

        // Send command to PTY handler task - completely lock-free
        tracing::info!(
            "[MANAGER] Sending PTY command via channel: Write {} bytes",
            data.len()
        );
        match pane.pty_cmd_tx.send(PtyCommand::Write { data }) {
            Ok(_) => {
                tracing::info!("[MANAGER] Input command sent successfully to PTY handler");
                tracing::info!("[MANAGER] Command queued for execution in PTY handler task");

                // Track input latency (T042)
                let elapsed = start.elapsed();
                if elapsed.as_millis() > 8 {
                    // PERF-002: Input latency should be < 8ms
                    tracing::warn!(
                        "[MANAGER] Input latency exceeded threshold: {}ms (target: <8ms)",
                        elapsed.as_millis()
                    );
                } else {
                    tracing::debug!("[MANAGER] Input latency: {}ms", elapsed.as_millis());
                }

                tracing::info!("[MANAGER] send_input complete!");
                Ok(())
            }
            Err(e) => {
                tracing::error!("[MANAGER] Failed to send PTY write command: {}", e);
                Err(PtyError::Io(std::io::Error::new(
                    std::io::ErrorKind::Other,
                    format!("PTY command send failed: {}", e),
                )))
            }
        }
    }

    /// Get a mutable reference to a pane
    fn get_pane_mut(
        &mut self,
        session_id: &str,
        pane_id: &str,
    ) -> Result<&mut TerminalPaneInternal, PtyError> {
        // Verify session exists
        if !self.sessions.contains_key(session_id) {
            return Err(PtyError::SessionNotFound(session_id.to_string()));
        }

        self.panes
            .get_mut(pane_id)
            .ok_or_else(|| PtyError::PaneNotFound(pane_id.to_string()))
    }

    /// Close a pane and terminate its PTY - lock-free approach
    pub async fn close_pane(&mut self, session_id: &str, pane_id: &str) -> Result<(), PtyError> {
        // Verify session exists
        if !self.sessions.contains_key(session_id) {
            return Err(PtyError::SessionNotFound(session_id.to_string()));
        }

        // Get the pane and send kill command to PTY handler task
        if let Some(pane) = self.panes.get(pane_id) {
            match pane.pty_cmd_tx.send(PtyCommand::Kill {
                signal: Signal::SIGTERM,
            }) {
                Ok(_) => {
                    tracing::info!(
                        "[MANAGER] Kill command sent successfully to PTY handler for pane {}",
                        pane_id
                    );
                }
                Err(e) => {
                    tracing::error!(
                        "[MANAGER] Failed to send PTY kill command for pane {}: {}",
                        pane_id,
                        e
                    );
                }
            }
        }

        // Remove from panes map
        self.panes.remove(pane_id);

        Ok(())
    }

    /// Close a session and all its panes - lock-free approach
    pub async fn close_session(&mut self, session_id: &str) -> Result<(), PtyError> {
        let session = self
            .sessions
            .get(session_id)
            .ok_or_else(|| PtyError::SessionNotFound(session_id.to_string()))?;

        // Clone pane_ids so we can iterate without holding a borrow
        let pane_ids: Vec<String> = session.pane_ids.clone();

        // Close all panes - send kill commands to PTY handler tasks
        for pane_id in pane_ids {
            if let Some(pane) = self.panes.get(&pane_id) {
                match pane.pty_cmd_tx.send(PtyCommand::Kill {
                    signal: Signal::SIGTERM,
                }) {
                    Ok(_) => {
                        tracing::info!(
                            "[MANAGER] Kill command sent successfully to PTY handler for pane {}",
                            pane_id
                        );
                    }
                    Err(e) => {
                        tracing::error!(
                            "[MANAGER] Failed to send PTY kill command for pane {}: {}",
                            pane_id,
                            e
                        );
                    }
                }
            }
            // Remove pane
            self.panes.remove(&pane_id);
        }

        // Remove session
        self.sessions.remove(session_id);

        Ok(())
    }

    /// Get all sessions
    pub fn get_sessions(&self) -> Vec<TerminalSession> {
        self.sessions
            .values()
            .map(|s| {
                let panes: Vec<TerminalPane> = s
                    .pane_ids
                    .iter()
                    .filter_map(|pid| self.panes.get(pid))
                    .map(|p| p.pane.clone())
                    .collect();

                TerminalSession {
                    id: s.id.clone(),
                    name: s.name.clone(),
                    panes,
                    is_remote: s.is_remote,
                    remote_host: s.remote_host.clone(),
                }
            })
            .collect()
    }

    /// Resize a pane's PTY - lock-free approach
    pub async fn resize_pane(
        &mut self,
        session_id: &str,
        pane_id: &str,
        rows: u16,
        cols: u16,
    ) -> Result<(), PtyError> {
        let pane = self.get_pane_mut(session_id, pane_id)?;

        // Send resize command to PTY handler task - completely lock-free
        match pane.pty_cmd_tx.send(PtyCommand::Resize { rows, cols }) {
            Ok(_) => {
                tracing::info!("[MANAGER] Resize command sent successfully to PTY handler");
                Ok(())
            }
            Err(e) => {
                tracing::error!("[MANAGER] Failed to send PTY resize command: {}", e);
                Err(PtyError::Io(std::io::Error::new(
                    std::io::ErrorKind::Other,
                    format!("PTY resize command send failed: {}", e),
                )))
            }
        }
    }

    /// Send interrupt signal (SIGINT / Ctrl+C) to a pane - lock-free approach
    pub async fn send_interrupt(
        &mut self,
        session_id: &str,
        pane_id: &str,
    ) -> Result<(), PtyError> {
        let pane = self.get_pane_mut(session_id, pane_id)?;

        // Send interrupt command to PTY handler task - completely lock-free
        match pane.pty_cmd_tx.send(PtyCommand::Kill {
            signal: Signal::SIGINT,
        }) {
            Ok(_) => {
                tracing::info!("[MANAGER] Interrupt command sent successfully to PTY handler");
                Ok(())
            }
            Err(e) => {
                tracing::error!("[MANAGER] Failed to send PTY interrupt command: {}", e);
                Err(PtyError::Io(std::io::Error::new(
                    std::io::ErrorKind::Other,
                    format!("PTY interrupt command send failed: {}", e),
                )))
            }
        }
    }
}
