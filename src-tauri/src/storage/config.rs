// storage/config.rs - Configuration file storage

use std::path::PathBuf;
use std::fs::File;
use std::io::Write;
use dirs::home_dir;

/// Get the configuration directory for ArkTermux
pub fn get_config_dir() -> Result<PathBuf, String> {
    let base = home_dir()
        .ok_or_else(|| "Cannot determine home directory".to_string())?;

    let config_dir = if cfg!(target_os = "macos") {
        base.join("Library").join("Application Support").join("arktermux")
    } else if cfg!(target_os = "linux") {
        base.join(".config").join("arktermux")
    } else if cfg!(target_os = "windows") {
        base.join("AppData").join("arktermux")
    } else {
        base.join(".arktermux")
    };

    // Create directory if it doesn't exist
    std::fs::create_dir_all(&config_dir)
        .map_err(|e| format!("Failed to create config dir: {}", e))?;

    Ok(config_dir)
}

/// Get the sessions file path
pub fn get_sessions_file() -> Result<PathBuf, String> {
    let config_dir = get_config_dir()?;
    Ok(config_dir.join("sessions.json"))
}

/// Get the settings file path
pub fn get_settings_file() -> Result<PathBuf, String> {
    let config_dir = get_config_dir()?;
    Ok(config_dir.join("settings.json"))
}

/// Atomic write helper (T072) - writes to temp file then renames
pub fn atomic_write(path: PathBuf, data: &[u8]) -> Result<(), String> {
    let temp_path = path.with_extension("tmp");

    // Write to temp file
    let mut file = File::create(&temp_path)
        .map_err(|e| format!("Failed to create temp file: {}", e))?;

    file.write_all(data)
        .map_err(|e| format!("Failed to write to temp file: {}", e))?;

    file.flush()
        .map_err(|e| format!("Failed to flush temp file: {}", e))?;

    // Atomic rename
    std::fs::rename(&temp_path, &path)
        .map_err(|e| format!("Failed to rename temp file: {}", e))?;

    Ok(())
}
