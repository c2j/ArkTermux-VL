# IPC Commands Contract: Rust Tauri 1.8 Backend

**Feature**: 001-rust-backend
**Date**: 2025-12-25
**Status**: Complete

## Overview

This document defines the Tauri IPC command interface between the React frontend and Rust backend. All commands follow the pattern:
- **Request**: Frontend calls `invoke('command_name', { args })`
- **Response**: Backend returns `Result<T, String>` (Ok(data) or Err(error_message))

---

## Conventions

### Error Handling

All commands return `Result<T, String>` where:
- `Ok(data)`: Success, contains response data
- `Err(message)`: Failure, contains user-readable error message

### ID Generation

- Session IDs: ULID string (e.g., `01ARZ3NDEKTSV4RRFFQ69G5FAV`)
- Pane IDs: ULID string
- Command Block IDs: ULID string
- Use `ulid` crate for generation

### Timestamps

- All timestamps are Unix seconds (`u64`)
- Use `chrono::Utc::now().timestamp()` for generation

---

## Lifecycle Commands

### `initialize`

Initialize the terminal manager and spawn default session.

**Request**:
```typescript
await invoke("initialize")
```

**Response**:
```typescript
void
```

**Errors**:
- `"Failed to create config directory"` - Filesystem permissions issue
- `"Failed to load settings"` - Settings file corrupted

**Implementation**:
```rust
#[tauri::command]
async fn initialize(
    state: State<'_, TerminalManager>,
) -> Result<(), String> {
    state.init().await
}
```

---

### `dispose`

Cleanup resources before application exit.

**Request**:
```typescript
await invoke("dispose")
```

**Response**:
```typescript
void
```

**Errors**: None (best-effort cleanup)

---

## Session Management Commands

### `get_sessions`

Get all active terminal sessions.

**Request**:
```typescript
const sessions = await invoke<TerminalSession[]>("get_sessions")
```

**Response**:
```typescript
TerminalSession[]
```

**Errors**: None (returns empty array if no sessions)

---

### `create_session`

Create a new local terminal session with default pane.

**Request**:
```typescript
const session = await invoke<TerminalSession>("create_session", {
  name: "Dev Session" // optional, defaults to "Session N"
})
```

**Response**:
```typescript
TerminalSession
```

**Errors**:
- `"Failed to spawn PTY"` - Shell executable not found or permission denied
- `"Session limit reached"` - More than 100 active sessions (DoS protection)

---

### `connect_ssh`

Connect to a remote host via SSH and create a session.

**Request**:
```typescript
const session = await invoke<TerminalSession>("connect_ssh", {
  config: {
    host: "example.com",
    port: 22,
    username: "user",
    authType: "password",
    password: "secret" // Never stored!
  }
})
```

**Response**:
```typescript
TerminalSession
```

**Errors**:
- `"Connection refused"` - Host not reachable or wrong port
- `"Authentication failed"` - Invalid credentials
- `"Connection timeout"` - No response within 3 seconds
- `"Host key verification failed"` - Man-in-the-middle attack suspected

---

### `close_session`

Close a session and terminate all its panes.

**Request**:
```typescript
await invoke("close_session", {
  sessionId: "01ARZ3NDEKTSV4RRFFQ69G5FAV"
})
```

**Response**:
```typescript
void
```

**Errors**:
- `"Session not found"` - Invalid session ID

---

### `rename_session`

Rename a session.

**Request**:
```typescript
await invoke("rename_session", {
  sessionId: "01ARZ3NDEKTSV4RRFFQ69G5FAV",
  name: "Production"
})
```

**Response**:
```typescript
void
```

**Errors**:
- `"Session not found"` - Invalid session ID

---

## Pane Management Commands

### `create_pane`

Create a new pane in a session.

**Request**:
```typescript
const paneId = await invoke<string>("create_pane", {
  sessionId: "01ARZ3NDEKTSV4RRFFQ69G5FAV",
  name: "Pane 2" // optional
})
```

**Response**:
```typescript
string // pane ID
```

**Errors**:
- `"Session not found"` - Invalid session ID
- `"Pane limit reached"` - Session already has 4 panes

---

### `close_pane`

Close a pane and terminate its PTY process.

**Request**:
```typescript
await invoke("close_pane", {
  sessionId: "01ARZ3NDEKTSV4RRFFQ69G5FAV",
  paneId: "01HZ5A3NDEKTSV4RRFFQ69G5FAV"
})
```

**Response**:
```typescript
void
```

**Errors**:
- `"Session not found"` - Invalid session ID
- `"Pane not found"` - Invalid pane ID

---

## Terminal I/O Commands

### `send_input`

Send user input (keystrokes) to a PTY.

**Request**:
```typescript
await invoke("send_input", {
  sessionId: "01ARZ3NDEKTSV4RRFFQ69G5FAV",
  paneId: "01HZ5A3NDEKTSV4RRFFQ69G5FAV",
  input: "echo 'Hello'\n" // UTF-8 encoded string
})
```

**Response**:
```typescript
void
```

**Errors**:
- `"Session not found"` - Invalid session ID
- `"Pane not found"` - Invalid pane ID
- `"PTY not running"` - Process already exited

**Performance Note**: This command MUST execute in < 8ms to meet PERF-001.

---

### `send_interrupt`

Send interrupt signal (Ctrl+C) to a PTY.

**Request**:
```typescript
await invoke("send_interrupt", {
  sessionId: "01ARZ3NDEKTSV4RRFFQ69G5FAV",
  paneId: "01HZ5A3NDEKTSV4RRFFQ69G5FAV"
})
```

**Response**:
```typescript
void
```

**Errors**:
- `"Session not found"` - Invalid session ID
- `"Pane not found"` - Invalid pane ID

---

### `resize_pane`

Resize the PTY terminal window (when user resizes UI).

**Request**:
```typescript
await invoke("resize_pane", {
  sessionId: "01ARZ3NDEKTSV4RRFFQ69G5FAV",
  paneId: "01HZ5A3NDEKTSV4RRFFQ69G5FAV",
  rows: 24,
  cols: 80
})
```

**Response**:
```typescript
void
```

**Errors**:
- `"Session not found"` - Invalid session ID
- `"Pane not found"` - Invalid pane ID

---

## Command History Commands

### `get_command_history`

Get command history for a pane.

**Request**:
```typescript
const history = await invoke<CommandBlock[]>("get_command_history", {
  sessionId: "01ARZ3NDEKTSV4RRFFQ69G5FAV",
  paneId: "01HZ5A3NDEKTSV4RRFFQ69G5FAV",
  limit: 100 // optional, default 1000
})
```

**Response**:
```typescript
CommandBlock[]
```

**Errors**: None (returns empty array if no history)

---

### `search_history`

Search command history by query string.

**Request**:
```typescript
const results = await invoke<CommandBlock[]>("search_history", {
  query: "git",
  limit: 50 // optional
})
```

**Response**:
```typescript
CommandBlock[]
```

**Errors**: None (returns empty array if no matches)

---

## Settings Commands

### `get_settings`

Get current terminal settings.

**Request**:
```typescript
const settings = await invoke<TerminalSettings>("get_settings")
```

**Response**:
```typescript
TerminalSettings
```

**Errors**: None (returns defaults if file missing)

---

### `update_settings`

Update terminal settings (partial update supported).

**Request**:
```typescript
await invoke("update_settings", {
  settings: {
    fontSize: 16,
    cursorBlink: false
  }
})
```

**Response**:
```typescript
void
```

**Errors**:
- `"Invalid font size"` - fontSize < 8 or > 72
- `"Invalid opacity"` - opacity < 0 or > 100

**Note**: Changes apply immediately to all panes (hot-reload).

---

## Session Persistence Commands

### `save_session`

Save current session configuration to disk.

**Request**:
```typescript
await invoke("save_session", {
  sessionId: "01ARZ3NDEKTSV4RRFFQ69G5FAV",
  name: "Dev Setup"
})
```

**Response**:
```typescript
void
```

**Errors**:
- `"Session not found"` - Invalid session ID
- `"Failed to write session file"` - Filesystem permissions

---

### `get_saved_sessions`

Get list of all saved sessions.

**Request**:
```typescript
const sessions = await invoke<SavedSession[]>("get_saved_sessions")
```

**Response**:
```typescript
SavedSession[]
```

**Errors**: None (returns empty array if file missing)

---

### `load_session`

Restore a saved session.

**Request**:
```typescript
await invoke("load_session", {
  sessionId: "01ARZ3NDEKTSV4RRFFQ69G5FAV"
})
```

**Response**:
```typescript
void
```

**Errors**:
- `"Session not found"` - Invalid session ID
- `"Failed to spawn PTY"` - Shell executable not found

---

### `delete_saved_session`

Delete a saved session from disk.

**Request**:
```typescript
await invoke("delete_saved_session", {
  sessionId: "01ARZ3NDEKTSV4RRFFQ69G5FAV"
})
```

**Response**:
```typescript
void
```

**Errors**:
- `"Session not found"` - Invalid session ID

---

## Git Integration Commands

### `get_git_status`

Get Git repository status for a directory.

**Request**:
```typescript
const status = await invoke<GitStatus | null>("get_git_status", {
  path: "/home/user/project" // optional, defaults to pane's CWD
})
```

**Response**:
```typescript
GitStatus | null // null if not in Git repo
```

**Errors**:
- `"Git not found"` - `git` executable not in PATH
- `"Not a Git repository"` - Path not under version control

---

## Broadcast Commands

### `broadcast_input`

Send input to all panes in a session.

**Request**:
```typescript
await invoke("broadcast_input", {
  sessionId: "01ARZ3NDEKTSV4RRFFQ69G5FAV",
  input: "uptime\n"
})
```

**Response**:
```typescript
void
```

**Errors**:
- `"Session not found"` - Invalid session ID
- `"No active panes"` - All panes have exited

---

## Command Summary Table

| Command | Request Args | Response Type | Can Fail? |
|---------|--------------|---------------|-----------|
| `initialize` | none | void | Yes |
| `dispose` | none | void | No |
| `get_sessions` | none | Session[] | No |
| `create_session` | name? | Session | Yes |
| `connect_ssh` | config | Session | Yes |
| `close_session` | sessionId | void | Yes |
| `rename_session` | sessionId, name | void | Yes |
| `create_pane` | sessionId, name? | paneId | Yes |
| `close_pane` | sessionId, paneId | void | Yes |
| `send_input` | sessionId, paneId, input | void | Yes |
| `send_interrupt` | sessionId, paneId | void | Yes |
| `resize_pane` | sessionId, paneId, rows, cols | void | Yes |
| `get_command_history` | sessionId, paneId, limit? | CommandBlock[] | No |
| `search_history` | query, limit? | CommandBlock[] | No |
| `get_settings` | none | Settings | No |
| `update_settings` | settings | void | Yes |
| `save_session` | sessionId, name | void | Yes |
| `get_saved_sessions` | none | SavedSession[] | No |
| `load_session` | sessionId | void | Yes |
| `delete_saved_session` | sessionId | void | Yes |
| `get_git_status` | path? | GitStatus \| null | Yes |
| `broadcast_input` | sessionId, input | void | Yes |

---

## Implementation Checklist

For each command, ensure:
- [ ] Function signature matches contract
- [ ] Error cases return `Err(String)` with user-friendly message
- [ ] Async operations use `.await`
- [ ] Validation checks performed (non-empty IDs, valid ranges)
- [ ] Unit tests for success and error paths
- [ ] Integration test with actual Tauri IPC call

---

## Versioning

This contract is version 1.0. Breaking changes require:
- Bumping version to 2.0
- Updating TypeScript types in frontend
- Migration guide for existing users
