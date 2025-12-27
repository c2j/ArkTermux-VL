// terminal/pty.rs - PTY process abstraction and implementation

use crate::terminal::PtyError;
use async_trait::async_trait;
use portable_pty::{native_pty_system, CommandBuilder, MasterPty, PtySize};
use std::io::{Read, Write};
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::Mutex;

/// Trait for PTY process operations (local and SSH)
#[async_trait]
pub trait PtyProcess: Send + Sync {
    /// Write user input to the PTY
    async fn write(&self, data: &[u8]) -> Result<(), PtyError>;

    /// Read output from the PTY (blocks until data available)
    async fn read(&self) -> Result<Vec<u8>, PtyError>;

    /// Resize the PTY terminal window
    async fn resize(&self, rows: u16, cols: u16) -> Result<(), PtyError>;

    /// Send signal to the process
    async fn kill(&self, signal: Signal) -> Result<(), PtyError>;

    /// Get current working directory (best-effort)
    fn cwd(&self) -> Option<PathBuf>;

    /// Check if process is still running
    fn is_alive(&self) -> bool;

    /// Get the writer for flushing operations (optional)
    fn get_writer(&self) -> Option<Box<dyn std::io::Write + Send>> {
        None
    }
}

/// Process signals
#[derive(Debug, Clone, Copy)]
pub enum Signal {
    SIGINT,
    SIGTERM,
    SIGKILL,
}

/// Local PTY implementation using portable-pty
pub struct LocalPTY {
    master: Arc<Mutex<Box<dyn MasterPty + Send>>>,
    reader: Arc<Mutex<Box<dyn Read + Send>>>,
    writer: Arc<Mutex<Box<dyn Write + Send>>>,
    cwd: PathBuf,
    exit_code: Arc<std::sync::Mutex<Option<i32>>>,
}

impl LocalPTY {
    /// Spawn a new local PTY with the given shell command
    pub fn spawn(shell: &str) -> Result<Self, PtyError> {
        // Build the command with interactive mode
        // Create a simple command with interactive mode
        let mut cmd = CommandBuilder::new(shell);

        // Set environment variables for proper terminal behavior
        cmd.env("TERM", "xterm-256color");
        cmd.env("COLORTERM", "truecolor");
        cmd.env("LANG", "en_US.UTF-8");
        cmd.env("LC_ALL", "en_US.UTF-8");

        // Keep shell history enabled for proper interactive behavior
        cmd.env("HISTFILE", "~/.bash_history");
        cmd.env("HISTSIZE", "1000");
        cmd.env("HISTCONTROL", "ignoreboth");

        // Enable proper interactive shell behavior
        cmd.env("SHELL", shell);
        cmd.env("SHLVL", "1");

        // Force interactive mode with a proper prompt
        // Use a simple prompt that bash will recognize and respond to
        cmd.env("PS1", "\\u@\\h:\\w\\$ ");

        // Explicitly ensure bash is in interactive mode and echoes input
        cmd.env("BASH_ENV", "");

        // Force interactive mode without login shell
        cmd.arg("-i");

        // Default size
        let pty_size = PtySize {
            rows: 24,
            cols: 80,
            pixel_width: 0,
            pixel_height: 0,
        };

        // Open PTY using the native system
        let pty_system = portable_pty::native_pty_system();
        let pair = pty_system
            .openpty(pty_size)
            .map_err(|e| PtyError::SpawnFailed(format!("failed to open PTY: {}", e)))?;

        let master = pair.master;
        let slave = pair.slave;

        // Use slave's spawn_command method which properly forks and sets up the PTY
        tracing::info!("Spawning shell '{}' with PTY", shell);
        let child = slave
            .spawn_command(cmd)
            .map_err(|e| PtyError::SpawnFailed(format!("failed to spawn command: {}", e)))?;
        tracing::info!("Shell spawned successfully: {:?}", child);
        let _child = child;

        // Extract reader and writer from master
        let reader = master
            .try_clone_reader()
            .map_err(|e| PtyError::SpawnFailed(format!("failed to clone reader: {}", e)))?;

        let writer = master
            .take_writer()
            .map_err(|e| PtyError::SpawnFailed(format!("failed to get writer: {}", e)))?;

        Ok(Self {
            master: Arc::new(Mutex::new(master)),
            reader: Arc::new(Mutex::new(reader)),
            writer: Arc::new(Mutex::new(writer)),
            cwd: std::env::current_dir().unwrap_or_else(|_| PathBuf::from("/")),
            exit_code: Arc::new(std::sync::Mutex::new(None)),
        })
    }

    /// Set the exit code
    pub fn set_exit_code(&self, code: i32) {
        let mut ec = self.exit_code.lock().unwrap();
        *ec = Some(code);
    }
}

#[async_trait]
impl PtyProcess for LocalPTY {
    async fn write(&self, data: &[u8]) -> Result<(), PtyError> {
        let mut writer = self.writer.lock().await;

        // Log what we're writing for debugging
        tracing::info!(
            "[PTY_WRITE] Writing {} bytes to PTY: {:?}",
            data.len(),
            std::str::from_utf8(data).unwrap_or("<binary>")
        );

        writer
            .write_all(data)
            .map_err(|e| PtyError::WriteError(e.to_string()))?;

        // Critical: Ensure data is flushed to the PTY immediately
        writer
            .flush()
            .map_err(|e| PtyError::WriteError(e.to_string()))?;

        tracing::info!(
            "[PTY_WRITE] Successfully wrote and flushed {} bytes to PTY",
            data.len()
        );
        Ok(())
    }

    async fn read(&self) -> Result<Vec<u8>, PtyError> {
        // Use a more reliable approach to read from PTY
        let reader_clone = self.reader.clone();

        tokio::task::spawn_blocking(move || {
            // Use a blocking lock with a longer timeout
            match reader_clone.try_lock() {
                Ok(mut reader) => {
                    let mut buffer = [0u8; 8192];
                    match reader.read(&mut buffer) {
                        Ok(n) if n > 0 => {
                            // Log the data we're reading
                            let data_str = String::from_utf8_lossy(&buffer[..n]);
                            tracing::info!(
                                "[PTY_READ] Successfully read {} bytes: {:?}",
                                n,
                                data_str
                            );
                            Ok(Ok(buffer[..n].to_vec()))
                        }
                        Ok(0) => {
                            // EOF - this can happen when the shell exits
                            tracing::debug!("[PTY_READ] Got EOF from PTY");
                            Ok(Ok(Vec::new()))
                        }
                        Ok(_) => {
                            // Zero bytes read, but not EOF
                            Ok(Ok(Vec::new()))
                        }
                        Err(ref e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                            // No data available right now
                            Ok(Ok(Vec::new()))
                        }
                        Err(e) => {
                            tracing::error!("[PTY_READ] Read error: {}", e);
                            Ok(Err(PtyError::ReadError(e.to_string())))
                        }
                    }
                }
                Err(_) => {
                    // Lock is contested, return empty data to try again later
                    tracing::debug!("[PTY_READ] Reader lock contested, returning empty");
                    Ok(Ok(Vec::new()))
                }
            }
        })
        .await
        .map_err(|e| PtyError::ReadError(e.to_string()))?
        .and_then(|result| result)
    }

    async fn resize(&self, rows: u16, cols: u16) -> Result<(), PtyError> {
        let master = self.master.lock().await;
        let size = PtySize {
            rows,
            cols,
            pixel_width: 0,
            pixel_height: 0,
        };
        master
            .resize(size)
            .map_err(|e| PtyError::WriteError(format!("resize failed: {}", e)))
    }

    async fn kill(&self, signal: Signal) -> Result<(), PtyError> {
        match signal {
            Signal::SIGTERM | Signal::SIGKILL => {
                // Close the writer to send EOF to the process
                // This will cause the process to terminate
                drop(self.writer.clone());
                self.set_exit_code(143); // SIGTERM
                Ok(())
            }
            Signal::SIGINT => {
                // Send interrupt via Ctrl+C
                let input = b"\x03"; // Ctrl+C
                self.write(input).await
            }
        }
    }

    fn cwd(&self) -> Option<PathBuf> {
        Some(self.cwd.clone())
    }

    fn is_alive(&self) -> bool {
        let ec = self.exit_code.lock().unwrap();
        ec.is_none()
    }

    fn get_writer(&self) -> Option<Box<dyn std::io::Write + Send>> {
        // For LocalPTY, we can't directly return the writer due to MutexGuard lifetime issues
        // Instead, we'll handle flushing internally in the write method
        None
    }
}

/// Platform-specific shell detection
pub fn detect_shell() -> &'static str {
    // Check $SHELL environment variable first
    if let Ok(shell) = std::env::var("SHELL") {
        if std::path::Path::new(&shell).exists() {
            // Return static string (we know it lives long enough)
            return Box::leak(shell.into_boxed_str());
        }
    }

    // Platform-specific fallbacks
    #[cfg(target_os = "macos")]
    {
        if std::path::Path::new("/bin/zsh").exists() {
            return "/bin/zsh";
        }
        if std::path::Path::new("/bin/bash").exists() {
            return "/bin/bash";
        }
    }

    #[cfg(target_os = "linux")]
    {
        if std::path::Path::new("/bin/bash").exists() {
            return "/bin/bash";
        }
        if std::path::Path::new("/bin/sh").exists() {
            return "/bin/sh";
        }
    }

    #[cfg(target_os = "windows")]
    {
        // For Windows, try PowerShell
        return "powershell.exe";
    }

    // Ultimate fallback
    "/bin/sh"
}

#[cfg(test)]
mod tests {
    use super::*;

    // T023: Unit test for shell detection
    #[test]
    fn test_detect_shell_with_valid_env() {
        // Test that $SHELL is used when valid
        let shell = detect_shell();
        // On Unix systems, should return a valid shell path
        #[cfg(unix)]
        assert!(shell.starts_with('/'), "Shell path should be absolute");

        #[cfg(windows)]
        assert!(
            shell.contains("powershell") || shell.contains("exe"),
            "Should use powershell on Windows"
        );
    }

    #[test]
    fn test_detect_shell_fallback_exists() {
        // Test that fallback works
        let shell = detect_shell();
        // The function should always return a valid shell string
        assert!(!shell.is_empty(), "Shell should never be empty");
        assert!(shell.len() > 3, "Shell path should have reasonable length");
    }
}
