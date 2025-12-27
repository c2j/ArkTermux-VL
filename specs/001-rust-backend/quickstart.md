# Quickstart: Rust Tauri 1.8 Backend Implementation

**Feature**: 001-rust-backend
**Date**: 2025-12-25
**Status**: Ready for Implementation

## Overview

This guide walks you through setting up the development environment and building the Rust Tauri 1.8 backend for ArkTermux. Follow these steps to go from zero to a running terminal emulator.

---

## Prerequisites

### Required Tools

Install these tools before starting:

1. **Rust** (1.70 or later)
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   rustup default stable
   ```

2. **Node.js** (18+)
   ```bash
   # Ubuntu/Debian
   sudo apt install nodejs npm

   # macOS
   brew install node

   # Windows
   # Download from https://nodejs.org/
   ```

3. **Platform-Specific Dependencies**

   **Ubuntu/Debian**:
   ```bash
   sudo apt install build-essential libwebkit2gtk-4.0-dev \
     libssl-dev libgtk-3-dev libayatana-appindicator3-dev \
     librsvg2-dev
   ```

   **macOS**:
   ```bash
   xcode-select --install
   ```

   **Windows**:
   - Install [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
   - Install [WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/)

### Verify Installation

```bash
rustc --version  # Should be 1.70+
node --version   # Should be 18+
cargo --version  # Should match rustc
```

---

## Project Setup

### 1. Clone and Navigate

```bash
cd /path/to/ArkTermux_VL
git checkout 001-rust-backend
```

### 2. Initialize Rust Backend

```bash
# Initialize Tauri project (if not already done)
cd src-tauri
cargo build
```

### 3. Install Dependencies

```bash
# Install Rust dependencies
cargo build

# Install frontend dependencies
cd ..
npm install
```

---

## Development Workflow

### Run Development Server

```bash
# Terminal 1: Run frontend dev server
npm run dev

# Terminal 2: Run Tauri dev mode (auto-reloads on changes)
npm run tauri dev
```

**Expected Output**:
- Application window opens within 10 seconds
- Default terminal session appears with shell prompt
- Typing commands executes in local shell

### Project Structure

```
src-tauri/
├── src/
│   ├── commands/          # Add new IPC commands here
│   ├── terminal/          # Implement PTY logic here
│   ├── storage/           # Add persistence logic here
│   ├── lib.rs             # Register commands here
│   └── main.rs            # Entry point (usually no changes)
├── Cargo.toml             # Add Rust dependencies here
└── tauri.conf.json        # Tauri configuration
```

---

## Implementation Checklist

### Phase 1: Core PTY (P1 - MVP)

Follow the `/speckit.tasks` output for detailed tasks. Quick reference:

- [ ] **Setup**: Initialize `portable-pty` integration
- [ ] **LocalPTY**: Implement `PtyProcess` trait for local shells
- [ ] **Commands**: Add `create_session`, `send_input`, `send_interrupt` handlers
- [ ] **Events**: Emit `terminal:output`, `terminal:exit` events
- [ ] **Testing**: Unit tests for spawn/write/read/close
- [ ] **Frontend**: Update `TauriTerminalService` to call new commands

**Success Criteria**: Type `ls -la` in terminal, see output, exit with Ctrl+D

### Phase 2: Multi-Pane (P1)

- [ ] **Pane Management**: Add `create_pane`, `close_pane` commands
- [ ] **State Management**: Track multiple panes per session
- [ ] **Testing**: Integration test with 2 panes running simultaneously
- [ ] **Frontend**: Connect split-pane UI to backend

**Success Criteria**: Split into 2 panes, run `top` in one, `htop` in other

### Phase 3: Tabs (P1)

- [ ] **Session Management**: Track multiple sessions (tabs)
- [ ] **Commands**: Add `close_session`, `rename_session`
- [ ] **Testing**: Create 3 tabs, verify independence
- [ ] **Frontend**: Connect tab UI to backend

**Success Criteria**: Create 3 tabs, run different commands in each, switch between them

### Phase 4: Persistence (P2)

- [ ] **Storage Layer**: Implement JSON file read/write
- [ ] **Commands**: Add `save_session`, `get_saved_sessions`, `load_session`
- [ ] **Testing**: Save session, restart app, restore session
- [ ] **Frontend**: Connect save/load UI to backend

**Success Criteria**: Save 3-tab session, restart, restore exactly

### Phase 5: SSH (P2)

- [ ] **SSH Client**: Integrate `thrussh` library
- [ ] **SSHPTY**: Implement `PtyProcess` trait for SSH
- [ ] **Commands**: Add `connect_ssh` command
- [ ] **Testing**: Connect to test server, execute commands
- [ ] **Frontend**: Connect SSH dialog to backend

**Success Criteria**: SSH into localhost, run `ls`, see output

### Phase 6: Settings (P2)

- [ ] **Config Storage**: Implement `TerminalSettings` persistence
- [ ] **Commands**: Add `get_settings`, `update_settings`
- [ ] **Hot-Reload**: Add file watcher for `settings.json`
- [ ] **Testing**: Change font size, verify applies immediately
- [ ] **Frontend**: Connect settings UI to backend

**Success Criteria**: Change font to 20px, all terminals update instantly

---

## Common Tasks

### Add a New IPC Command

1. **Define handler** in `src-tauri/src/commands/<module>.rs`:
   ```rust
   #[tauri::command]
   async fn my_command(arg: String) -> Result<String, String> {
       Ok(format!("Hello, {}", arg))
   }
   ```

2. **Register in `src-tauri/src/lib.rs`**:
   ```rust
   fn main() {
       tauri::Builder::default()
           .invoke_handler(tauri::generate_handler![
               commands::my_command,
               // ... other commands
           ])
           .run(tauri::generate_context!())
           .expect("error while running tauri application");
   }
   ```

3. **Call from frontend**:
   ```typescript
   import { invoke } from "@tauri-apps/api/tauri";
   const result = await invoke<string>("my_command", { arg: "World" });
   ```

### Add a New Event

1. **Emit from backend**:
   ```rust
   app.emit_all("my_event", MyPayload { field: "value" })?;
   ```

2. **Listen in frontend**:
   ```typescript
   import { listen } from "@tauri-apps/api/event";
   const unlisten = await listen<MyPayload>("my_event", (event) => {
       console.log(event.payload.field);
   });
   ```

### Run Tests

```bash
# Unit tests (fast, no UI)
cd src-tauri
cargo test

# Integration tests (require Tauri app)
cargo test --test integration_tests

# Contract tests (validate IPC signatures)
cargo test --test contract_tests
```

### Debug Logging

Enable debug logging in development:

```bash
RUST_LOG=debug npm run tauri dev
```

View logs in:
- **Terminal**: Stdout appears in console
- **File**: `$CONFIG_DIR/arktermux/logs/arktermux.log`

---

## Troubleshooting

### "PTY spawn failed"

**Problem**: Shell executable not found

**Solution**:
```bash
# Verify shell exists
which bash
echo $SHELL

# Check logs for attempted path
RUST_LOG=trace npm run tauri dev | grep shell
```

### "Connection refused" for SSH

**Problem**: SSH server not running or wrong port

**Solution**:
```bash
# Test SSH connection manually
ssh -p 22 user@host

# Check firewall
sudo ufw status
```

### "Events not received in frontend"

**Problem**: Event listener not set up correctly

**Solution**:
```typescript
// Verify listener is registered BEFORE emitting
const unlisten = await listen("event_name", handler);
console.log("Listener registered");

// In backend, verify emit_all is called
app.emit_all("event_name", payload)?;
```

### High memory usage

**Problem**: Output buffers growing unbounded

**Solution**:
- Verify `CommandBlock` history limit (1000 commands max)
- Check PTY output buffer size (10,000 lines max)
- Profile with `valgrind` or `heaptrack`:
  ```bash
  valgrind --leak-check=full npm run tauri dev
  ```

---

## Performance Tuning

### Measure Latency

Use built-in performance metrics:

```typescript
// Enable performance events
await invoke("enable_performance_metrics");

// Listen to metrics
await listen<PerformanceMetricsEvent>("performance:metrics", (event) => {
    console.log(`Input latency: ${event.payload.metrics.inputLatencyMs}ms`);
    console.log(`Output latency: ${event.payload.metrics.outputLatencyMs}ms`);
});
```

### Reduce Memory Footprint

If memory exceeds 100MB per session:
```rust
// In src-tauri/src/terminal/manager.rs
const MAX_OUTPUT_LINES: usize = 10_000;
const MAX_COMMAND_HISTORY: usize = 1_000;

// Prune old history
pane.history.truncate(MAX_COMMAND_HISTORY);
```

### Improve I/O Throughput

If output latency exceeds 16ms:
```rust
// Increase batch size (trades latency for throughput)
const BATCH_SIZE: usize = 2048; // Default 1024
```

---

## Next Steps

1. **Run `/speckit.tasks`** to generate the implementation task list
2. **Start with Phase 1** (Core PTY) - this is the MVP foundation
3. **Write tests first** (per Constitution Principle V)
4. **Commit after each phase** - small, incremental commits
5. **Validate against spec** - ensure all user stories pass acceptance tests

---

## Additional Resources

- [Tauri 1.8 Documentation](https://tauri.app/v1/guides/)
- [portable-pty crate](https://docs.rs/portable-pty/)
- [Tokio async runtime](https://tokio.rs/)
- [Rust async book](https://rust-lang.github.io/async-book/)
- [Project Constitution](../../.specify/memory/constitution.md)
- [IPC Commands Contract](./contracts/ipc-commands.md)
- [Events Contract](./contracts/events.md)

---

## Getting Help

- **Logs**: Check `$CONFIG_DIR/arktermux/logs/arktermux.log`
- **Tests**: Run `cargo test` to verify backend logic
- **Spec**: Review `spec.md` for user scenarios
- **Research**: Check `research.md` for technical decisions

**Status**: Ready for implementation - all design artifacts complete.
