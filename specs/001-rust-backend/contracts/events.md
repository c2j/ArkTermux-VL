# Events Contract: Rust Tauri 1.8 Backend

**Feature**: 001-rust-backend
**Date**: 2025-12-25
**Status**: Complete

## Overview

This document defines the backend-initiated events that the frontend listens to. Events are pushed via Tauri's event system:
- **Backend emits**: `app.emit("event_name", payload)`
- **Frontend listens**: `listen("event_name", callback)`

---

## Conventions

### Event Naming

Event names use `:` separator and lowercase:
- `terminal:output` - PTY output data
- `terminal:exit` - Process exit notification
- `session:connected` - SSH connection result

### Payload Format

All payloads are serializable via `serde_json`:
```rust
#[derive(Clone, Serialize, Deserialize)]
pub struct EventPayload {
    // fields...
}
```

### Unsubscribe

Frontend MUST call `unlisten()` to prevent memory leaks:
```typescript
const unlisten = await listen("event_name", handler);
// Later:
unlisten();
```

---

## Terminal Events

### `terminal:output`

Emitted when PTY produces output (stdout/stderr). This is the primary event for terminal rendering.

**Payload**:
```typescript
interface TerminalOutputEvent {
  sessionId: string;
  paneId: string;
  data: string; // UTF-8 encoded output
  timestamp: number; // Unix timestamp
}
```

**Emit Frequency**: Batched every 16ms or 1024 bytes, whichever first (PERF-002 optimization).

**Example**:
```rust
event_tx.send(TerminalEvent::Output {
    session_id: session.id.clone(),
    pane_id: pane.id.clone(),
    data: String::from_utf8_lossy(&output_bytes).to_string(),
    timestamp: now(),
});
```

**Frontend Handler**:
```typescript
const unlisten = await listen<TerminalOutputEvent>("terminal:output", (event) => {
    const { sessionId, paneId, data } = event.payload;
    // Write to xterm.js instance
    terminalInstance.write(data);
});
```

---

### `terminal:exit`

Emitted when a PTY process exits (shell closed, command finished, etc.).

**Payload**:
```typescript
interface TerminalExitEvent {
  sessionId: string;
  paneId: string;
  exitCode: number; // 0 = success, non-zero = error
  timestamp: number;
}
```

**Emit Conditions**:
- Shell exits (user types `exit` or Ctrl+D)
- Command completes (for non-interactive sessions)
- PTY killed via `close_pane` or `close_session`

**Example**:
```rust
event_tx.send(TerminalEvent::Exit {
    session_id: session.id.clone(),
    pane_id: pane.id.clone(),
    exit_code: child.wait().await?,
    timestamp: now(),
});
```

**Frontend Handler**:
```typescript
await listen<TerminalExitEvent>("terminal:exit", (event) => {
    const { sessionId, paneId, exitCode } = event.payload;
    if (exitCode === 0) {
        showNotification("Process exited successfully");
    } else {
        showNotification(`Process exited with code ${exitCode}`, "error");
    }
    // Update UI to show pane as closed
});
```

---

## Session Events

### `session:connected`

Emitted when SSH connection succeeds or fails.

**Payload**:
```typescript
interface SessionConnectedEvent {
  sessionId: string;
  success: boolean;
  message?: string; // Error message if success = false
  remoteHost: string; // Connected host
}
```

**Emit Conditions**:
- SSH handshake completes successfully (success=true)
- Authentication fails (success=false)
- Connection timeout (success=false)

**Example**:
```rust
match ssh_client.connect(config).await {
    Ok(session) => {
        emit(SessionConnectedEvent {
            session_id: session.id.clone(),
            success: true,
            remote_host: config.host.clone(),
            message: None,
        });
    }
    Err(e) => {
        emit(SessionConnectedEvent {
            session_id: session_id.clone(),
            success: false,
            remote_host: config.host.clone(),
            message: Some(e.to_string()),
        });
    }
}
```

**Frontend Handler**:
```typescript
await listen<SessionConnectedEvent>("session:connected", (event) => {
    const { sessionId, success, message } = event.payload;
    if (success) {
        showNotification("SSH connection established");
    } else {
        showNotification(`SSH connection failed: ${message}`, "error");
    }
});
```

---

### `session:saved`

Emitted when a session is successfully persisted to disk.

**Payload**:
```typescript
interface SessionSavedEvent {
  sessionId: string;
  name: string;
  timestamp: number;
}
```

**Frontend Handler**:
```typescript
await listen<SessionSavedEvent>("session:saved", (event) => {
    const { sessionId, name } = event.payload;
    showNotification(`Session "${name}" saved`);
    refreshSessionsList();
});
```

---

### `session:loaded`

Emitted when a saved session is restored.

**Payload**:
```typescript
interface SessionLoadedEvent {
  sessionId: string;
  name: string;
  paneCount: number;
  timestamp: number;
}
```

**Frontend Handler**:
```typescript
await listen<SessionLoadedEvent>("session:loaded", (event) => {
    const { sessionId, name, paneCount } = event.payload;
    showNotification(`Session "${name}" restored with ${paneCount} panes`);
    // Switch to restored tab
    switchToTab(sessionId);
});
```

---

## Settings Events

### `settings:updated`

Emitted when terminal settings change (via `update_settings` or hot-reload).

**Payload**:
```typescript
interface SettingsUpdatedEvent {
  settings: TerminalSettings;
  source: "user" | "hot_reload";
  timestamp: number;
}
```

**Emit Conditions**:
- User changes settings via settings dialog
- File watcher detects `settings.json` modification

**Example**:
```rust
event_tx.send(SettingsUpdatedEvent {
    settings: new_settings.clone(),
    source: SettingsSource::User,
    timestamp: now(),
});
```

**Frontend Handler**:
```typescript
await listen<SettingsUpdatedEvent>("settings:updated", (event) => {
    const { settings, source } = event.payload;
    // Apply to all terminal instances
    updateAllTerminals(settings);
    if (source === "hot_reload") {
        showNotification("Settings reloaded from disk");
    }
});
```

---

## Error Events

### `error:pty`

Emitted when a PTY operation fails unexpectedly.

**Payload**:
```typescript
interface PtyErrorEvent {
  sessionId: string;
  paneId: string;
  error: string;
  recoverable: boolean; // Can user retry?
  timestamp: number;
}
```

**Emit Conditions**:
- PTY read fails (process crashed)
- PTY write fails (process already exited)
- Resize fails (PTY already closed)

**Example**:
```rust
match pty.write(data).await {
    Ok(_) => {},
    Err(e) => {
        emit(PtyErrorEvent {
            session_id: session.id.clone(),
            pane_id: pane.id.clone(),
            error: e.to_string(),
            recoverable: false, // Write errors usually fatal
            timestamp: now(),
        });
    }
}
```

**Frontend Handler**:
```typescript
await listen<PtyErrorEvent>("error:pty", (event) => {
    const { sessionId, paneId, error, recoverable } = event.payload;
    if (recoverable) {
        showWarning(`PTY error: ${error}. You may retry.`);
    } else {
        showError(`Fatal PTY error: ${error}`);
        markPaneAsClosed(sessionId, paneId);
    }
});
```

---

### `error:ssh`

Emitted when SSH operation fails after connection established.

**Payload**:
```typescript
interface SSHErrorEvent {
  sessionId: string;
  error: string;
  timestamp: number;
}
```

**Emit Conditions**:
- SSH write fails (connection lost)
- SSH read fails (remote host disconnected)
- Channel allocation fails

**Frontend Handler**:
```typescript
await listen<SSHErrorEvent>("error:ssh", (event) => {
    const { sessionId, error } = event.payload;
    showError(`SSH error: ${error}`);
    showReconnectDialog(sessionId);
});
```

---

## Performance Events

### `performance:metrics`

Emitted periodically (every 10 seconds) with performance metrics. Only emitted in debug mode or when performance panel is open.

**Payload**:
```typescript
interface PerformanceMetricsEvent {
  sessionId: string;
  paneId: string;
  metrics: {
    inputLatencyMs: number; // Average input latency
    outputLatencyMs: number; // Average output latency
    memoryUsageMb: number; // Resident set size
    cpuUsagePercent: number; // CPU usage (0-100)
  };
  timestamp: number;
}
```

**Frontend Handler**:
```typescript
await listen<PerformanceMetricsEvent>("performance:metrics", (event) => {
    const { metrics } = event.payload;
    updateDebugPanel({
        latency: metrics.inputLatencyMs + metrics.outputLatencyMs,
        memory: metrics.memoryUsageMb,
        cpu: metrics.cpuUsagePercent,
    });
});
```

---

## Event Summary Table

| Event Name | Payload | Frequency | Required Listener? |
|------------|---------|-----------|-------------------|
| `terminal:output` | Output data | High (batched 16ms) | Yes (terminal rendering) |
| `terminal:exit` | Exit code | On process exit | Yes (cleanup) |
| `session:connected` | Connection result | On SSH connect | Yes (UX feedback) |
| `session:saved` | Saved session | On save | Optional (notification) |
| `session:loaded` | Restored session | On load | Yes (tab switching) |
| `settings:updated` | New settings | On change | Yes (apply settings) |
| `error:pty` | Error details | On PTY error | Yes (error handling) |
| `error:ssh` | Error details | On SSH error | Yes (error handling) |
| `performance:metrics` | Metrics | Every 10s (debug) | Optional (debug panel) |

---

## Event Flow Diagrams

### Typical Terminal Session

```
User Types Command
    │
    ▼
Frontend: send_input() ──────────────────► Backend: write to PTY
    │                                            │
    │                                            ▼
    │                                    PTY produces output
    │                                            │
    │                                            ▼
Frontend ◄─────────────────────────── Backend: emit("terminal:output")
    │
    ▼
xterm.js writes to screen
    │
    ▼
Process exits
    │
    ▼
Backend: emit("terminal:exit") ────────► Frontend: Show exit status
```

### SSH Connection Flow

```
User enters SSH credentials
    │
    ▼
Frontend: connect_ssh() ──────────────► Backend: Start SSH handshake
    │                                            │
    │                                            ▼
    │                                    Handshake completes
    │                                            │
    │              ┌──────────────────────────────┘
    │              │
    ▼              ▼
Frontend ◄─── emit("session:connected", {success: true})
    │
    ▼
User types command
    │
    ▼
Frontend: send_input() ────────────────► Backend: Write to SSH channel
    │                                            │
    ▼                                            ▼
Frontend ◄────────────────────────────── emit("terminal:output")
```

---

## Backend Implementation

### Event Channel Setup

```rust
use tokio::sync::broadcast;

#[derive(Clone, Serialize, Deserialize)]
pub enum TerminalEvent {
    Output { session_id: String, pane_id: String, data: String, timestamp: u64 },
    Exit { session_id: String, pane_id: String, exit_code: i32, timestamp: u64 },
    // ... other events
}

pub struct TerminalManager {
    event_tx: broadcast::Sender<TerminalEvent>,
}

impl TerminalManager {
    pub fn new() -> Self {
        let (event_tx, _) = broadcast::channel(1000);
        Self { event_tx }
    }

    pub fn subscribe_events(&self) -> broadcast::Receiver<TerminalEvent> {
        self.event_tx.subscribe()
    }
}
```

### Tauri Event Emitter

```rust
// In lib.rs
use tauri::Manager;

pub fn spawn_event_forwarder(
    app: tauri::AppHandle,
    mut rx: broadcast::Receiver<TerminalEvent>,
) {
    tokio::spawn(async move {
        while let Ok(event) = rx.recv().await {
            match event {
                TerminalEvent::Output { session_id, pane_id, data, timestamp } => {
                    let payload = TerminalOutputEvent {
                        sessionId: session_id,
                        paneId: pane_id,
                        data,
                        timestamp,
                    };
                    let _ = app.emit_all("terminal:output", payload);
                }
                // ... other events
            }
        }
    });
}
```

---

## Frontend Implementation

### Event Listener Setup

```typescript
// src/lib/terminal/tauri-terminal-service.ts
import { listen } from "@tauri-apps/api/event";

export class TauriTerminalService implements ITerminalService {
    private unlisteners: Array<() => Promise<void>> = [];

    async initialize(): Promise<void> {
        // Subscribe to terminal output
        const unlistenOutput = await listen<TerminalOutputEvent>(
            "terminal:output",
            (event) => this.handleOutput(event.payload)
        );
        this.unlisteners.push(unlistenOutput);

        // Subscribe to terminal exit
        const unlistenExit = await listen<TerminalExitEvent>(
            "terminal:exit",
            (event) => this.handleExit(event.payload)
        );
        this.unlisteners.push(unlistenExit);

        // ... other listeners
    }

    async dispose(): Promise<void> {
        for (const unlisten of this.unlisteners) {
            await unlisten();
        }
        this.unlisteners = [];
    }

    private handleOutput(event: TerminalOutputEvent): void {
        const { sessionId, paneId, data } = event;
        const terminal = this.getTerminal(sessionId, paneId);
        terminal?.write(data);
    }

    private handleExit(event: TerminalExitEvent): void {
        const { sessionId, paneId, exitCode } = event;
        this.markPaneClosed(sessionId, paneId);
        this.showExitNotification(exitCode);
    }
}
```

---

## Performance Considerations

### Event Batching

- **Output events**: Batch every 16ms or 1024 bytes to reduce IPC overhead
- **Performance metrics**: Throttle to once per 10 seconds
- **Error events**: Immediate (no batching)

### Memory Management

- Frontend MUST unsubscribe from events when components unmount
- Backend event channel has capacity of 1000 messages (configurable)
- Slow listeners are skipped (`broadcast::channel` behavior)

---

## Versioning

This event contract is version 1.0. Breaking changes require:
- Bumping version to 2.0
- Updating TypeScript payload types
- Migration guide for existing listeners
