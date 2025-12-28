// terminal/ssh.rs - SSH PTY implementation using thrussh 0.40+

use crate::terminal::{PtyError, PtyProcess, Signal, SSHConnectionConfig, SSHAuthType};
use async_trait::async_trait;
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::Mutex;
use thrussh::{client, ChannelId};
use std::net::ToSocketAddrs;
use std::time::Duration;

struct Client {
    output_tx: tokio::sync::mpsc::UnboundedSender<Vec<u8>>,
    exit_code: Arc<std::sync::Mutex<Option<i32>>>,
}

impl client::Handler for Client {
    type Error = anyhow::Error;

    async fn check_server_key(self, _server_public_key: &thrussh_keys::key::PublicKey) -> Result<(Self, bool), Self::Error> {
        Ok((self, true))
    }

    async fn data(self, _channel: ChannelId, data: &[u8], session: client::Session) -> Result<(Self, client::Session), Self::Error> {
        let _ = self.output_tx.send(data.to_vec());
        Ok((self, session))
    }

    async fn exit_status(self, _channel: ChannelId, code: u32, session: client::Session) -> Result<(Self, client::Session), Self::Error> {
         if let Ok(mut lock) = self.exit_code.lock() {
             *lock = Some(code as i32);
         }
         Ok((self, session))
    }
}

pub struct SSHPTY {
    channel: Arc<Mutex<client::Channel>>,
    // We keep the session handle to explicitly manage lifecycle if needed, 
    // but Channel keeps the session alive via its sender.
    // For now, we drop the handle.
    cwd: PathBuf,
    exit_code: Arc<std::sync::Mutex<Option<i32>>>,
    output_rx: Arc<Mutex<tokio::sync::mpsc::UnboundedReceiver<Vec<u8>>>>,
}

impl SSHPTY {
    pub async fn connect(config: SSHConnectionConfig) -> Result<Self, PtyError> {
        let config_ssh = thrussh::client::Config::default();
        let config_ssh = Arc::new(config_ssh);
        
        let (tx, rx) = tokio::sync::mpsc::unbounded_channel();
        let exit_code = Arc::new(std::sync::Mutex::new(None));
        
        let sh = Client {
            output_tx: tx,
            exit_code: exit_code.clone(),
        };

        let addr = format!("{}:{}", config.host, config.port);
        let socket_addr = addr.to_socket_addrs()
            .map_err(|e| PtyError::SpawnFailed(format!("Invalid address {}: {}", addr, e)))?
            .next()
            .ok_or_else(|| PtyError::SpawnFailed(format!("Could not resolve address {}", addr)))?;

        let connect_future = thrussh::client::connect(config_ssh, socket_addr, sh);
        let mut handle = tokio::time::timeout(Duration::from_secs(5), connect_future)
            .await
            .map_err(|_| PtyError::SpawnFailed("Connection timed out".to_string()))?
            .map_err(|e| PtyError::SpawnFailed(format!("Connection failed: {}", e)))?;

        // Authenticate
        let auth_res = match config.auth_type {
            SSHAuthType::Password => {
                if let Some(password) = &config.password {
                    handle.authenticate_password(&config.username, password).await
                } else {
                    return Err(PtyError::SpawnFailed("Password required for password auth".to_string()));
                }
            },
            SSHAuthType::PrivateKey => {
                return Err(PtyError::SpawnFailed("Key auth not yet implemented".to_string()));
            },
            SSHAuthType::Agent => {
                 // handle.authenticate_future is generic, requires agent client.
                 return Err(PtyError::SpawnFailed("Agent auth not yet implemented".to_string()));
            }
        };

        if !auth_res.map_err(|e| PtyError::SpawnFailed(format!("Auth error: {}", e)))? {
             return Err(PtyError::SpawnFailed("Authentication failed".to_string()));
        }

        // Open channel
        let mut channel = handle.channel_open_session().await
            .map_err(|e| PtyError::SpawnFailed(format!("Failed to open channel: {}", e)))?;

        // Request PTY
        channel.request_pty(true, "xterm-256color", 80, 24, 0, 0, &[]).await
            .map_err(|e| PtyError::SpawnFailed(format!("Failed to request PTY: {}", e)))?;

        // Start shell
        channel.request_shell(true).await
            .map_err(|e| PtyError::SpawnFailed(format!("Failed to start shell: {}", e)))?;

        Ok(Self {
            channel: Arc::new(Mutex::new(channel)),
            cwd: PathBuf::from(""), 
            exit_code,
            output_rx: Arc::new(Mutex::new(rx)),
        })
    }
}

#[async_trait]
impl PtyProcess for SSHPTY {
    async fn write(&self, data: &[u8]) -> Result<(), PtyError> {
        let mut channel = self.channel.lock().await;
        // Channel::data takes Read. &[u8] implements AsyncRead.
        channel.data(data).await
            .map_err(|e| PtyError::WriteError(e.to_string()))?;
        Ok(())
    }

    async fn read(&self) -> Result<Vec<u8>, PtyError> {
        let mut rx = self.output_rx.lock().await;
        match rx.recv().await {
            Some(data) => Ok(data),
            None => Ok(Vec::new()),
        }
    }

    async fn resize(&self, rows: u16, cols: u16) -> Result<(), PtyError> {
        let mut channel = self.channel.lock().await;
        channel.window_change(cols as u32, rows as u32, 0, 0).await
            .map_err(|e| PtyError::WriteError(e.to_string()))
    }

    async fn kill(&self, signal: Signal) -> Result<(), PtyError> {
        match signal {
             Signal::SIGINT => {
                 self.write(&[3]).await 
             },
             _ => {
                 // Close channel? No method close()? 
                 // It has disconnect? No, disconnect is on Handle.
                 // Maybe close() is implied by dropping?
                 // thrussh::client::Channel doesn't have close() method visible in snippet, but has eof().
                 // It has eof().
                 // And Handle has channel_close(id).
                 // So we need Handle to close channel?
                 // Or Channel sends EOF.
                 let mut channel = self.channel.lock().await;
                 let _ = channel.eof().await;
                 Ok(())
             }
        }
    }

    fn cwd(&self) -> Option<PathBuf> {
        None
    }

    fn is_alive(&self) -> bool {
        let ec = self.exit_code.lock().unwrap();
        ec.is_none()
    }

    fn get_writer(&self) -> Option<Box<dyn std::io::Write + Send>> {
        None
    }
}
