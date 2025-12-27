# Research: Rust Tauri 1.8 Backend Implementation

**Feature**: 001-rust-backend
**Date**: 2025-12-25
**Status**: Complete

## Overview

This document consolidates research findings for implementing the ArkTermux Rust backend. All technical unknowns have been resolved through analysis of requirements documents, existing design specifications, and Rust/Tauri best practices.

---

## PTY Process Management

### Decision: Use `portable-pty` crate

**Rationale**:
- Cross-platform PTY support (Windows, macOS, Linux)
- Async-compatible API via `futures-rs`
- Actively maintained (last update within 6 months)
- Minimal dependencies, reduces bloat
- Proven in production by similar terminals (VS Code, Alacritty use similar approaches)

**Alternatives Considered**:
- `pty-rs` - Less mature, limited Windows support
- `expect`-style spawning - Too slow, synchronous only
- Direct OS syscalls - Too complex, defeats cross-platform goal

**Implementation Notes**:
- Use `portable_pty::Child` as the core abstraction
- Spawn shell process with user's default shell (bash/zsh/fish/PowerShell)
- Async reader task forwards output to frontend via Tauri events
- Implement clean SIGTERM/SIGKILL for process termination

---

## Async Runtime

### Decision: Use `tokio` with `multi_thread` scheduler

**Rationale**:
- Tauri 1.8 officially recommends and bundles tokio
- `multi_thread` scheduler enables blocking I/O in separate threads
- Excellent async ecosystem (tokio-process, tokio-serial)
- Time-tested, battle-hardened in production

**Alternatives Considered**:
- `async-std` - Less mature, fewer Tauri examples
- `smol` - Too experimental for PTY-critical path
- `futures` only - Too low-level, would rebuild runtime logic

**Implementation Notes**:
- Runtime configured in `src-tauri/src/main.rs`
- Use `#[tokio::main]` for async command handlers
- PTY reader tasks spawned with `tokio::spawn`

---

## SSH Client

### Decision: Use `thrussh` library for pure-Rust SSH

**Rationale**:
- Pure Rust implementation, no C dependency on libssh2
- Async/await support via tokio integration
- Supports password and key-based authentication
- Actively maintained, good documentation

**Alternatives Considered**:
- `openssh` crate - Requires OpenSSH binary installed (not portable)
- `ssh2` crate - C dependency, compilation issues on Windows
- Paramiko-style Python bridges - Too slow, violates performance goals

**Implementation Notes**:
- SSH sessions wrapped in same `PTYProcess` trait as local PTYs
- Connection timeout set to 3 seconds (per PERF-007)
- Auth failures return detailed error messages for frontend display
- Implement reconnection logic for network interruptions

---

## IPC Communication Pattern

### Decision: Tauri Commands + Event Streaming

**Rationale**:
- Tauri 1.8's `#[tauri::command]` macro is idiomatic and type-safe
- Events (`emit`, `listen`) enable real-time streaming without polling
- Built-in serialization (serde_json) reduces boilerplate
- Bidirectional: commands for requests, events for pushes

**Alternatives Considered**:
- WebSocket bridge - Unnecessary complexity, same process
- gRPC over loopback - Overkill, adds latency
- Shared memory + channels - Too low-level, loses Tauri safety nets

**Implementation Notes**:
- Command handlers in `src-tauri/src/commands/` directory
- Use `Result<T, String>` return types for error propagation
- Batch PTY output events (emit every 16ms or 100 lines, whichever first)
- Frontend service layer (`tauri-terminal-service.ts`) wraps invoke() calls

---

## Session Persistence

### Decision: JSON file storage in user config directory

**Rationale**:
- Simple, human-readable (users can edit manually if needed)
- Cross-platform path via `dirs::config_dir()`
- Sufficient for single-user desktop app
- No database overhead

**Alternatives Considered**:
- SQLite - Overkill, adds dependency, slower for small configs
- TOML/YAML - More complex parsing, JSON is standard
- Browser localStorage - Frontend-only, backend can't access

**Implementation Notes**:
- Config directory: `$HOME/.config/arktermux/` (Linux), `~/Library/Application Support/` (macOS), `%APPDATA%` (Windows)
- Session file: `sessions.json`
- Settings file: `settings.json`
- Atomic writes (write to temp file, then rename) to prevent corruption
- Implement hot-reload via file watcher (`notify` crate)

---

## Error Handling Strategy

### Decision: Structured Errors with Context via `anyhow` + `thiserror`

**Rationale**:
- `anyhow` for application-level errors (quick context, no boilerplate)
- `thiserror` for library-level errors (public API, typed errors)
- Error chains preserve root cause for debugging
- Frontend receives human-readable messages via `Display` impl

**Alternatives Considered**:
- Raw strings - Lose type safety, no error chaining
- Custom enum only - Too much boilerplate for quick scripts
- `failure` crate - Deprecated in favor of anyhow/thiserror

**Implementation Notes**:
- Command errors: `Result<T, String>` (Tauri requirement)
- Internal errors: `Result<T, anyhow::Error>`
- Log full error chain with `tracing::error!`
- Return user-friendly message to frontend (no stack traces in production)

---

## Logging and Observability

### Decision: `tracing` + `tracing-subscriber` + `tracing-appender`

**Rationale**:
- Structured logging (key-value pairs) for queryability
- `tracing` spans map naturally to terminal sessions/panes
- `tracing-appender` enables rolling file logs
- Compatible with tokio metrics

**Alternatives Considered**:
- `log` crate - Less powerful, no spans
- `env_logger` - Too simple, no file rotation
- `slog` - Less ergonomic API

**Implementation Notes**:
- Log level: INFO by default, DEBUG in dev builds
- Log file: `$CONFIG_DIR/arktermux/logs/arktermux.log`
- Rolling: 10 files, 10MB each
- Include session_id, pane_id in all log records
- Performance metrics exposed via custom span fields (latency_ms)

---

## Testing Strategy

### Decision: Test-First with Unit + Integration + Contract Tests

**Rationale**:
- Constitution mandates test-first for Rust backend (Principle V)
- Unit tests for pure functions (shell detection, path parsing)
- Integration tests for PTY operations (spawn, write, read, close)
- Contract tests verify IPC command signatures

**Alternatives Considered**:
- Tests after implementation - Violates constitution, misses design feedback
- Property-based testing - Overkill for this domain
- Snapshot testing - Not applicable for backend

**Implementation Notes**:
- Unit tests in `src-tauri/src/*/tests.rs` modules
- Integration tests in `tests/` directory (require running Tauri app)
- Contract tests validate serde JSON serialization matches frontend types
- Use `tempfile` crate for test fixtures
- Mock SSH server via `openssh` test fixture or container

---

## Performance Optimization

### Decision: I/O Batching + Lazy Session Loading

**Rationale**:
- Constitution requires < 16ms output latency (PERF-002)
- Sending every byte via IPC is too slow (serialization overhead)
- Batch output reduces round trips

**Alternatives Considered**:
- Zero-copy shared memory - Complex, Tauri doesn't expose
- WebRTC data channels - Overkill, same process
- Unbuffered streaming - Fails latency budgets

**Implementation Notes**:
- Buffer PTY output in `Vec<u8>` (1024 bytes or 16ms, whichever first)
- Flush buffer on: timeout, newline (for interactive commands), or explicit flush request
- Session loading: Lazy initialization (spawn PTY on first user interaction, not app start)
- Memory: Enforce per-pane output buffer limit (10,000 lines max, per PERF-003)

---

## Cross-Platform Shell Detection

### Decision: Platform-Specific Shell Fallback Chain

**Rationale**:
- Different OSes have different default shells (bash/zsh on Unix, PowerShell/cmd on Windows)
- Users may install custom shells (fish, nushell)
- Graceful fallback if shell not found

**Implementation**:
```
Linux:
  1. $SHELL environment variable
  2. /bin/bash
  3. /bin/sh

macOS:
  1. $SHELL environment variable
  2. /bin/zsh (macOS default)
  3. /bin/bash

Windows:
  1. $SHELL if set (Git Bash, WSL)
  2. powershell.exe -NoLogo
  3. cmd.exe
```

---

## Security Considerations

### Decision: Least Privilege + No Credential Storage

**Rationale**:
- Terminal has same permissions as user (no sandboxing)
- SSH passwords: Ask every time (no storage per FR-012)
- SSH keys: Use user's `.ssh/id_rsa` (already protected by file permissions)

**Alternatives Considered**:
- System keychain - Adds platform complexity, out of scope for MVP
- Encrypted credential store - Future enhancement (P3)
- Password caching - Security risk, violates defense-in-depth

**Implementation Notes**:
- Never log passwords or SSH keys
- Validate SSH connection configs (reject empty host/port)
- Sanitize session save paths (prevent path traversal attacks)
- Chroot not implemented (desktop app, not web service)

---

## Dependency Summary

### Core Dependencies

```toml
[dependencies]
tauri = { version = "1.8", features = ["shell-open"] }
tokio = { version = "1.35", features = ["full"] }
portable-pty = "0.8"
thrussh = "0.21"          # SSH client
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
tracing = "0.1"
tracing-subscriber = { version = "0.3", features = ["env-filter", "json"] }
tracing-appender = "0.2"
anyhow = "1.0"
thiserror = "1.0"
dirs = "5.0"              # Config directory paths
notify = "6.1"            # File watcher for hot-reload

[dev-dependencies]
tempfile = "3.8"          # Test fixtures
```

---

## Open Questions Resolved

All technical unknowns from the specification have been resolved:

1. **PTY library chosen**: `portable-pty` (cross-platform, async)
2. **SSH client chosen**: `thrussh` (pure Rust, async)
3. **Async runtime**: `tokio` with `multi_thread` scheduler
4. **Session storage**: JSON files in config directory
5. **Error handling**: `anyhow` + `thiserror` with context
6. **Logging**: `tracing` ecosystem with file rotation
7. **Testing**: Test-first with unit/integration/contract layers
8. **Performance optimization**: Output batching (16ms / 1024 bytes)
9. **Shell detection**: Platform-specific fallback chain
10. **Security**: No credential storage, least privilege

**No further research required** - Ready to proceed to Phase 1 (Design & Contracts).
