# Data Model: Rust Tauri 1.8 Backend Implementation

**Feature**: 001-rust-backend
**Date**: 2025-12-25
**Status**: Complete

## Overview

This document defines the core data entities for the ArkTermux backend. These entities map directly to the frontend TypeScript interfaces defined in `docs/IPC.md` and enable type-safe IPC communication between Rust and React.

---

## Entity Relationship Diagram

```
┌─────────────────┐
│ TerminalSession │
│─────────────────│
│ id: String      │───┬──────< contains ───────┐
│ name: String    │   │                         │
│ panes: Vec<>    │   │                         ▼
│ is_remote: bool │   │              ┌──────────────────┐
│ remote_host:    │   │              │  TerminalPane    │
│   Option<String>│   │              │──────────────────│
└─────────────────┘   │              │ id: String       │
                      │              │ name: String     │
                      │              │ pty: Box<dyn     │
                      │              │   PtyProcess>    │
┌─────────────────┐   │              │ cwd: String      │
│ SavedSession    │   │              │ history: Vec<>   │
│─────────────────┤   │              │ is_active: bool  │
│ id: String      │   │              └──────────────────┘
│ name: String    │   │
│ tabs: Vec<>     │   │
│ created_at: u64 │   │
│ updated_at: u64 │   │
└─────────────────┘   │
                      │
┌─────────────────┐   │
│ TerminalSettings│   │
│─────────────────│   │
│ font_size: u8   │   │
│ font_family:    │   │
│   String        │   │
│ cursor_style:   │   │
│   CursorStyle   │   │
│ ...             │   │
└─────────────────┘   │
                      │
                      │
┌─────────────────┐   │
│ CommandBlock    │   │
│─────────────────│   │
│ id: String      │   │
│ command: String │   │
│ output: Vec<>   │   │
│ status: Enum    │   │
│ exit_code:      │   │
│   Option<i32>   │   │
└─────────────────┘   │
                      │
                      │
                      ▼
          ┌───────────────────┐
          │  PTYProcess       │
          │  (trait)          │
          │───────────────────│
          │ write()           │
          │ read()            │
          │ resize()          │
          │ kill()            │
          └───────────────────┘
                    △
                    │
        ┌───────────┴────────────┐
        │                        │
┌───────────────┐      ┌─────────────────┐
│ LocalPTY      │      │ SSHPTY          │
│───────────────│      │─────────────────│
│ child: Child  │      │ session: Session│
└───────────────┘      │ channel: Channel│
                       └─────────────────┘
```

---

## Core Entities

### 1. TerminalSession

Represents a logical tab containing one or more terminal panes. Sessions are the top-level container for terminal instances.

**Rust Struct**:
```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TerminalSession {
    pub id: String,
    pub name: String,
    pub panes: Vec<TerminalPane>,
    pub is_remote: bool,
    pub remote_host: Option<String>,
    pub created_at: u64, // Unix timestamp
}
```

**TypeScript Interface**:
```typescript
interface TerminalSession {
  id: string;
  name: string;
  panes: TerminalPane[];
  isRemote?: boolean;
  remoteHost?: string;
}
```

**Validation Rules**:
- `id`: Non-empty UUID or ULID string
- `name`: 1-100 characters, printable ASCII
- `panes`: At least 1 pane, maximum 4 panes (quad split)
- `is_remote`: If true, `remote_host` must be Some

**State Transitions**:
```
Created → Active → Closing → Closed
            ↓
         Error (if PTY spawn fails)
```

**Relationships**:
- Contains 1-4 `TerminalPane` instances
- Associated with 0-1 `SavedSession` (when persisted)

---

### 2. TerminalPane

Represents a single PTY process (local shell or SSH session) within a session. Each pane has independent state and process handle.

**Rust Struct**:
```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TerminalPane {
    pub id: String,
    pub name: String,
    pub active: bool,
}

// Backend-only fields (not sent to frontend)
pub struct TerminalPaneInternal {
    pub pane: TerminalPane,
    pub pty: Box<dyn PtyProcess>,
    pub cwd: PathBuf,
    pub history: Vec<CommandBlock>,
    pub exit_code: Option<i32>,
}
```

**TypeScript Interface**:
```typescript
interface TerminalPane {
  id: string;
  name: string;
  active?: boolean;
}
```

**Validation Rules**:
- `id`: Non-empty string, unique within session
- `name`: Optional, defaults to "Pane 1", "Pane 2", etc.
- `active`: Only one pane per session can be active at a time

**State Transitions**:
```
Spawned → Running → Exited (exit_code set)
            ↓
         Killed (user force-close)
```

**Relationships**:
- Belongs to 1 `TerminalSession`
- Contains 0-N `CommandBlock` (command history)
- Wraps 1 `PtyProcess` trait object (backend-only)

---

### 3. PTYProcess (Trait)

Abstract interface for pseudo-terminal processes, implemented by local shells and SSH sessions. Enables polymorphic handling of different PTY types.

**Rust Trait**:
```rust
#[async_trait]
pub trait PtyProcess: Send + Sync {
    /// Write user input to the PTY
    async fn write(&mut self, data: &[u8]) -> Result<(), PtyError>;

    /// Read output from the PTY (blocks until data available)
    async fn read(&mut self) -> Result<Vec<u8>, PtyError>;

    /// Resize the PTY terminal window
    async fn resize(&mut self, rows: u16, cols: u16) -> Result<(), PtyError>;

    /// Send signal to the process (SIGINT, SIGTERM, SIGKILL)
    async fn kill(&mut self, signal: Signal) -> Result<(), PtyError>;

    /// Get current working directory (best-effort, may fail)
    fn cwd(&self) -> Option<PathBuf>;

    /// Check if process is still running
    fn is_alive(&self) -> bool;
}
```

**Implementations**:

#### LocalPTY (portable-pty wrapper)
```rust
pub struct LocalPTY {
    child: Box<portable_pty::Child>,
    cwd: PathBuf,
}
```

#### SSHPTY (thrussh session wrapper)
```rust
pub struct SSHPTY {
    session: thrussh::client::Session,
    channel: thrussh::client::Channel,
    cwd: PathBuf,
}
```

---

### 4. CommandBlock

Represents a single executed command and its output. Stored in pane history for search and replay.

**Rust Struct**:
```rust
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
```

**TypeScript Interface**:
```typescript
interface CommandBlock {
  id: string;
  command: string;
  output: string[];
  status: "success" | "error" | "running" | "pending";
  timestamp?: string;
  exitCode?: number;
}
```

**Validation Rules**:
- `command`: Non-empty string
- `output`: Max 10,000 lines (enforced to prevent memory exhaustion)
- `status`: Transitions: Pending → Running → (Success | Error)

**Relationships**:
- Belongs to 1 `TerminalPane` (via history Vec)

---

### 5. SavedSession

Persisted session configuration that can be restored after application restart. Stores layout and working directories, not live PTY processes.

**Rust Struct**:
```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SavedSession {
    pub id: String,
    pub name: String,
    pub tabs: Vec<SavedTab>,
    pub created_at: u64,
    pub updated_at: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SavedTab {
    pub id: String,
    pub name: String,
    pub mode: TerminalMode, // "single" | "split" | "quad"
    pub panes: Vec<SavedPane>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SavedPane {
    pub id: String,
    pub name: String,
    pub cwd: String,
}
```

**TypeScript Interface**:
```typescript
interface SavedSession {
  id: string;
  name: string;
  tabs: SavedTab[];
  createdAt: number;
  updatedAt: number;
}

interface SavedTab {
  id: string;
  name: string;
  mode: "single" | "split" | "quad";
  panes: SavedPane[];
}

interface SavedPane {
  id: string;
  name: string;
  cwd?: string;
}
```

**Storage**:
- JSON file at `$CONFIG_DIR/arktermux/sessions.json`
- Array of `SavedSession` objects
- Atomic writes (temp file + rename)

**Validation Rules**:
- `name`: Unique across all saved sessions
- `panes`: 1-4 panes per tab (matches TerminalPane constraints)

---

### 6. TerminalSettings

User-customizable terminal appearance and behavior. Applied globally to all panes.

**Rust Struct**:
```rust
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
    pub opacity: u8, // 0-100 (percentage)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum CursorStyle {
    Block,
    Underline,
    Bar,
}
```

**TypeScript Interface**:
```typescript
interface TerminalSettings {
  fontSize: number;
  fontFamily: string;
  cursorStyle: "block" | "underline" | "bar";
  cursorBlink: boolean;
  scrollback: number;
  bellSound: boolean;
  copyOnSelect: boolean;
  wordWrap: boolean;
  ligatures: boolean;
  opacity: number;
}
```

**Defaults**:
```rust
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
```

**Storage**:
- JSON file at `$CONFIG_DIR/arktermux/settings.json`
- Hot-reload via file watcher (notify crate)

---

### 7. SSHConnectionConfig

SSH connection parameters for remote terminal sessions.

**Rust Struct**:
```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SSHConnectionConfig {
    pub host: String,
    pub port: u16,
    pub username: String,
    pub auth_type: SSHAuthType,
    pub password: Option<String>, // Never persisted!
    pub private_key_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SSHAuthType {
    Password,
    Key,
}
```

**TypeScript Interface**:
```typescript
interface SSHConnectionConfig {
  host: string;
  port: string;
  username: string;
  authType: "password" | "key";
  password?: string;
  privateKeyPath?: string;
}
```

**Validation Rules**:
- `host`: Valid hostname or IP address (non-empty)
- `port`: 1-65535, default 22
- `username`: Non-empty
- `auth_type`: If Password, `password` field required; if Key, `private_key_path` required
- `password`: Never stored in `SavedSession` (user must re-enter)

---

### 8. GitStatus

Git repository state information for the Git status panel.

**Rust Struct**:
```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GitStatus {
    pub branch: String,
    pub ahead: usize,
    pub behind: usize,
    pub modified: Vec<String>,
    pub staged: Vec<String>,
    pub untracked: Option<Vec<String>>,
}
```

**TypeScript Interface**:
```typescript
interface GitStatus {
  branch: string;
  ahead: number;
  behind: number;
  modified: string[];
  staged: string[];
  untracked?: string[];
}
```

**Validation Rules**:
- `branch`: Non-empty (empty means not in Git repo)
- File paths: Relative to repo root, Unix-style slashes

---

## Collections and Indexing

### In-Memory State

```rust
pub struct TerminalManager {
    sessions: HashMap<String, TerminalSessionInternal>, // session_id -> session
    panes: HashMap<String, TerminalPaneInternal>,       // pane_id -> pane
    settings: TerminalSettings,
    event_tx: broadcast::Sender<TerminalEvent>,        // Event broadcast channel
}
```

**Lookup Patterns**:
- Session by ID: `sessions.get(session_id)`
- Pane by ID: `panes.get(pane_id)`
- Panes by session: `sessions.get(session_id).panes`
- Active pane by session: Filter `panes` where `active == true`

### Persisted State

- **sessions.json**: `Vec<SavedSession>`
- **settings.json**: `TerminalSettings` (single object)
- Indices: Linear search (acceptable for < 100 sessions)

---

## Concurrency and Thread Safety

### Thread Safety Guarantees

- `TerminalManager`: Wrapped in `Arc<Mutex<T>>` for safe shared access
- `PtyProcess` trait: Requires `Send + Sync` (async trait methods)
- Event channel: `broadcast::Sender` is clone-safe for multiple writers

### Lock Ordering

To prevent deadlocks, always acquire locks in this order:
1. `TerminalManager` lock (if needed)
2. Individual session/pane locks (if needed)

**Example**:
```rust
let manager = manager.lock().await;
let session = manager.sessions.get(session_id);
// Never lock another manager while holding this lock
```

---

## Memory Management

### Buffer Limits

- **Output buffer per pane**: 10,000 lines max (enforced in `PTYProcess::read`)
- **Command history per pane**: 1,000 commands max (LRU eviction)
- **Total sessions**: Unlimited (constrained by user memory)

### Cleanup Strategy

- Drop `PtyProcess` when pane closed (kills child process)
- Prune `CommandBlock` output after 24 hours (keep metadata only)
- Background task runs every hour to free memory

---

## Type Mapping: Rust ↔ TypeScript

| Rust Type | TypeScript Type | Notes |
|-----------|-----------------|-------|
| `String` | `string` | UTF-8 guaranteed |
| `Vec<String>` | `string[]` | Array of strings |
| `HashMap<K, V>` | `Record<K, V>` | JSON object |
| `Option<T>` | `T \| undefined` | Null coalescing |
| `u64` | `number` | Unix timestamp |
| `i32` | `number` | Exit codes |
| `bool` | `boolean` | |
| `enum` | `string` union | Serde serializes as string |

---

## Serialization

All entities implement `Serialize` and `Deserialize` from `serde` for IPC communication:

```rust
use serde::{Serialize, Deserialize};

#[derive(Serialize, Deserialize)]
pub struct TerminalSession {
    // ...
}
```

**JSON Schema** (for frontend codegen):
```json
{
  "$ref": "#/definitions/TerminalSession",
  "definitions": {
    "TerminalSession": {
      "type": "object",
      "properties": {
        "id": { "type": "string" },
        "name": { "type": "string" },
        "panes": { "type": "array", "items": { "$ref": "#/definitions/TerminalPane" } },
        "isRemote": { "type": "boolean" },
        "remoteHost": { "type": "string" }
      },
      "required": ["id", "name", "panes"]
    }
  }
}
```

---

## Validation Summary

### Compile-Time Guarantees

- Rust type system prevents invalid states (e.g., `SSHAuthType::Password` without password field at construction)
- `serde` validation at IPC boundary (deserialization fails on malformed JSON)

### Runtime Validation

```rust
impl TerminalSession {
    pub fn validate(&self) -> Result<(), ValidationError> {
        if self.id.is_empty() {
            return Err(ValidationError::EmptyId);
        }
        if self.panes.is_empty() || self.panes.len() > 4 {
            return Err(ValidationError::InvalidPaneCount);
        }
        // ... more checks
        Ok(())
    }
}
```

---

## Open Questions

All data model decisions finalized:
- ✅ Entity relationships defined
- ✅ Validation rules specified
- ✅ Concurrency strategy established
- ✅ Memory limits enforced
- ✅ Type-safe IPC guaranteed

**No further design required** - Ready for contract generation.
