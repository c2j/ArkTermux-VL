# Tasks: Rust Tauri 1.8 Backend Implementation

**Input**: Design documents from `/specs/001-rust-backend/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅

**Tests**:
- **Rust Backend**: Tests are MANDATORY (Test-First NON-NEGOTIABLE per constitution Principle V)
- **React Frontend**: Tests are OPTIONAL (discretionary, based on feature complexity)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3...)
- Include exact file paths in descriptions

## Path Conventions

- **Tauri Desktop (ArkTermux)**: `src-tauri/src/` (Rust backend), `src/` (React frontend), `tests/` (backend tests)
- Backend code goes in `src-tauri/src/` with integration tests in `tests/`
- Frontend code goes in `src/` with optional tests in `src/__tests__/`
- Tauri commands (IPC) defined in `src-tauri/src/lib.rs`
- All paths in tasks use these conventions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and Tauri backend structure

- [X] T001 Create src-tauri/src directory structure (commands/, terminal/, storage/)
- [X] T002 Add core dependencies to src-tauri/Cargo.toml (tauri 1.5, portable-pty 0.8, tokio 1.35, thrussh 0.21, serde, tracing, ulid, dirs)
- [X] T003 [P] Configure Rust toolchain: Set edition to "2021" in src-tauri/Cargo.toml
- [X] T004 [P] Setup clippy and rustfmt: Add to .gitignore and pre-commit hooks
- [X] T005 [P] Create tests/ directory structure (integration/, contract/)
- [X] T006 Initialize src-tauri/src/main.rs with basic Tauri setup
- [X] T007 Create src-tauri/src/lib.rs with command registration placeholder

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T008 Implement PtyProcess trait in src-tauri/src/terminal/pty.rs (write, read, resize, kill, cwd, is_alive methods)
- [X] T009 [P] Define core error types in src-tauri/src/terminal/mod.rs (PtyError, SessionError using thiserror)
- [X] T010 [P] Setup tracing logging in src-tauri/src/main.rs (tracing-subscriber with file appender to $CONFIG_DIR/arktermux/logs/)
- [X] T011 Implement TerminalManager struct in src-tauri/src/terminal/manager.rs (HashMap sessions/panes, broadcast event channel, Arc<Mutex<T>> wrapper)
- [X] T012 [P] Create config directory helper in src-tauri/src/storage/config.rs (use dirs crate, create $CONFIG_DIR/arktermux/)
- [X] T013 Define all data entities in src-tauri/src/terminal/mod.rs (TerminalSession, TerminalPane, CommandBlock, TerminalSettings with Serialize/Deserialize)
- [X] T014 [P] Implement event enum in src-tauri/src/terminal/mod.rs (TerminalEvent enum with Output, Exit, Connected variants)
- [X] T015 Setup tokio multi_thread runtime in src-tauri/src/main.rs
- [X] T016 [P] Create shell detection logic in src-tauri/src/terminal/pty.rs (platform-specific shell fallback: $SHELL, /bin/bash, /bin/zsh, powershell.exe)
- [X] T017 Implement ULID generation helper in src-tauri/src/terminal/mod.rs (use ulid crate)

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Local Terminal Session Management (Priority: P1) 🎯 MVP

**Goal**: Enable local shell execution with real-time output streaming and basic process control

**Independent Test**: Launch application, type `echo "Hello World"`, see output appear. Type `ls -la`, see directory listing. Press Ctrl+C, interrupt process. Close pane, verify process terminates.

### Tests for User Story 1 (Backend MANDATORY) ⚠️

> **IMPORTANT**: Write tests FIRST, ensure they FAIL before implementation (Test-First NON-NEGOTIABLE)

- [X] T018 [P] [US1] Contract test for initialize command in tests/contract/ipc_contract_tests.rs (verify returns Result<(), String>)
- [X] T019 [P] [US1] Contract test for create_session command in tests/contract/ipc_contract_tests.rs (verify returns TerminalSession with 1 pane)
- [X] T020 [P] [US1] Contract test for send_input command in tests/contract/ipc_contract_tests.rs (verify accepts sessionId, paneId, input)
- [X] T021 [P] [US1] Integration test for local PTY spawn in tests/integration/terminal_tests.rs (spawn bash, write "echo test\n", read output)
- [X] T022 [P] [US1] Integration test for PTY cleanup in tests/integration/terminal_tests.rs (spawn process, kill, verify exit code)
- [X] T023 [P] [US1] Unit test for shell detection in src-tauri/src/terminal/pty.rs (mock $SHELL, verify fallback chain)

### Implementation for User Story 1

- [X] T024 [US1] Implement LocalPTY struct in src-tauri/src/terminal/pty.rs (wrap portable_pty::Child, implement PtyProcess trait)
- [X] T025 [US1] Implement PTY spawn logic in src-tauri/src/terminal/pty.rs (detect shell, spawn with portable_pty::command().spawn_pty())
- [X] T026 [US1] Implement LocalPTY::write in src-tauri/src/terminal/pty.rs (forward to child.writer.write)
- [X] T027 [US1] Implement LocalPTY::read in src-tauri/src/terminal/pty.rs (forward to child.reader.try_read, batch 1024 bytes or 16ms)
- [X] T028 [US1] Implement LocalPTY::resize in src-tauri/src/terminal/pty.rs (forward to child.resize)
- [X] T029 [US1] Implement LocalPTY::kill in src-tauri/src/terminal/pty.rs (send SIGTERM via child.kill())
- [X] T030 [US1] Implement PTY reader task in src-tauri/src/terminal/manager.rs (tokio::spawn async task, read from PTY, emit terminal:output events)
- [X] T031 [US1] Implement initialize command in src-tauri/src/lib.rs (create TerminalManager, init config dir, load settings)
- [X] T032 [US1] Implement create_session command in src-tauri/src/commands/session.rs (generate ULID session/pane IDs, spawn LocalPTY, store in manager.sessions HashMap)
- [X] T033 [US1] Implement send_input command in src-tauri/src/commands/terminal.rs (lookup pane, call pty.write(), error if not running)
- [X] T034 [US1] Implement send_interrupt command in src-tauri/src/commands/terminal.rs (send SIGINT signal via pty.kill(Signal::SIGINT))
- [X] T035 [US1] Implement close_session command in src-tauri/src/commands/session.rs (iterate panes, call pty.kill(), remove from manager.sessions)
- [X] T036 [US1] Implement close_pane command in src-tauri/src/commands/terminal.rs (call pty.kill(), remove from session.panes Vec)
- [X] T037 [US1] Implement resize_pane command in src-tauri/src/commands/terminal.rs (call pty.resize(rows, cols))
- [X] T038 [US1] Implement TerminalManager::init in src-tauri/src/terminal/manager.rs (create broadcast channel, set up event forwarding task)
- [X] T039 [US1] Implement event forwarding in src-tauri/src/lib.rs (spawn task that subscribes to TerminalManager events, calls app.emit_all for terminal:output and terminal:exit)
- [X] T040 [US1] Register all commands in src-tauri/src/lib.rs (add invoke_handler with initialize, create_session, send_input, send_interrupt, close_session, close_pane, resize_pane)
- [X] T041 [US1] Add tracing instrumentation to src-tauri/src/commands/session.rs (log session creation with session_id, pane_id)
- [X] T042 [US1] Add performance metrics tracking in src-tauri/src/terminal/manager.rs (measure input/output latency with std::time::Instant)

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Multi-Pane Split Terminal (Priority: P1)

**Goal**: Enable 2-pane and 4-pane split layouts with independent PTY processes

**Independent Test**: Split terminal into 2 panes. Type `echo "pane 1"` in left, verify output only in left. Type `echo "pane 2"` in right, verify output only in right. Switch focus, verify input goes to active pane. Run `top` in pane 1, switch to pane 2, verify `top` continues running.

### Tests for User Story 2 (Backend MANDATORY) ⚠️

- [X] T043 [P] [US2] Integration test for multi-pane session in tests/integration/session_tests.rs (create session with 2 panes, write to both, verify independent output)
- [X] T044 [P] [US2] Integration test for pane limit in tests/integration/session_tests.rs (attempt to create 5th pane, verify error returned)

### Implementation for User Story 2

- [X] T045 [US2] Implement create_pane command in src-tauri/src/commands/session.rs (validate session has < 4 panes, generate ULID pane_id, spawn new LocalPTY, append to session.panes Vec)
- [X] T046 [US2] Implement pane activation tracking in src-tauri/src/terminal/manager.rs (add active field to TerminalPaneInternal, ensure only 1 active pane per session)
- [X] T047 [US2] Implement pane validation in src-tauri/src/commands/terminal.rs (verify pane exists in session before sending input)
- [X] T048 [US2] Add error handling for pane limit in src-tauri/src/commands/session.rs (return Err("Pane limit reached") if session.panes.len() >= 4)
- [X] T049 [US2] Update create_session to support initial pane count in src-tauri/src/commands/session.rs (accept optional pane_count parameter, spawn 1-4 panes)
- [X] T050 [US2] Add tracing for multi-pane operations in src-tauri/src/commands/session.rs (log pane creation with session_id, pane_count)
- [X] T051 [US2] Implement memory limits per pane in src-tauri/src/terminal/manager.rs (enforce 10,000 line output buffer limit per pane)

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Tab Management (Priority: P1)

**Goal**: Support multiple independent tab sessions with separate working directories

**Independent Test**: Create 3 tabs. Run `cd /tmp` in tab 1, `cd /home` in tab 2, `cd /var` in tab 3. Switch between tabs, verify each maintains its working directory. Close tab 2, verify tab 2's panes terminate but tabs 1 and 3 remain active.

### Tests for User Story 3 (Backend MANDATORY) ⚠️

- [X] T052 [P] [US3] Integration test for multi-tab sessions in tests/integration/session_tests.rs (create 3 sessions, verify independent state)
- [X] T053 [P] [US3] Integration test for tab isolation in tests/integration/session_tests.rs (close middle tab, verify other tabs unaffected)

### Implementation for User Story 3

- [X] T054 [US3] Implement get_sessions command in src-tauri/src/commands/session.rs (return Vec<TerminalSession> from manager.sessions.values())
- [X] T055 [US3] Implement rename_session command in src-tauri/src/commands/session.rs (lookup session, update name field)
- [X] T056 [US3] Add session cleanup on close in src-tauri/src/commands/session.rs (verify session exists before close_session, propagate error if not found)
- [X] T057 [US3] Implement session isolation verification in src-tauri/src/terminal/manager.rs (ensure sessions HashMap doesn't share pane references)
- [X] T058 [US3] Add tracing for session lifecycle in src-tauri/src/commands/session.rs (log session create/rename/close with session_id)
- [X] T059 [US3] Update initialize command to auto-create default session in src-tauri/src/lib.rs (spawn 1-pane session on app start for convenience)

**Checkpoint**: All P1 user stories should now be independently functional (MVP complete!)

---

## Phase 6: User Story 4 - Session Persistence (Priority: P2)

**Goal**: Save and restore terminal sessions (tabs, panes, working directories) to disk

**Independent Test**: Create session with 2 tabs and split-pane layout. Save as "Dev Setup". Close app. Reopen. Load "Dev Setup". Verify exact tab/pane layout restored. Verify working directories preserved.

### Tests for User Story 4 (Backend MANDATORY) ⚠️

- [X] T060 [P] [US4] Unit test for session serialization in tests/integration/session_tests.rs (create session, serialize to JSON, verify fields)
- [X] T061 [P] [US4] Unit test for session file I/O in tests/integration/session_tests.rs (save session, read file, verify SavedSession matches)
- [X] T062 [P] [US4] Integration test for save/load cycle in tests/integration/session_tests.rs (save session, load session, verify panes recreated)

### Implementation for User Story 4

- [X] T063 [US4] Implement SavedSession entities in src-tauri/src/terminal/mod.rs (SavedSession, SavedTab, SavedPane structs with Serialize/Deserialize)
- [X] T064 [US4] Implement session file storage in src-tauri/src/storage/config.rs (define SESSIONS_FILE path, create $CONFIG_DIR/arktermux/sessions.json)
- [X] T065 [US4] Implement save_session command in src-tauri/src/commands/session.rs (create SavedSession from current sessions, serialize to JSON, atomic write to temp file + rename)
- [X] T066 [US4] Implement get_saved_sessions command in src-tauri/src/commands/session.rs (read sessions.json, deserialize to Vec<SavedSession>, return)
- [X] T067 [US4] Implement load_session command in src-tauri/src/commands/session.rs (read SavedSession, recreate sessions/panes, spawn LocalPTY for each pane, chdir to saved cwd)
- [X] T068 [US4] Implement delete_saved_session command in src-tauri/src/commands/session.rs (read sessions.json, remove matching session, write back)
- [X] T069 [US4] Add error handling for corrupted sessions.json in src-tauri/src/storage/config.rs (return empty Vec if file missing or invalid JSON)
- [X] T070 [US4] Implement working directory tracking in src-tauri/src/terminal/pty.rs (track cwd in TerminalPaneInternal, update on CD commands via shell prompt parsing)
- [X] T071 [US4] Add tracing for session persistence in src-tauri/src/commands/session.rs (log save/load operations with session name, file path)
- [X] T072 [US4] Implement atomic write helper in src-tauri/src/storage/config.rs (write to temp file, fs::rename to prevent corruption)

---

## Phase 7: User Story 5 - SSH Remote Connection (Priority: P2)

**Goal**: Enable SSH client connections to remote hosts with password/key authentication

**Independent Test**: Connect to test SSH server (localhost:22). Enter username and password. Verify SSH session connects. Type `ls -la`, verify remote directory listing displayed. Type `pwd`, verify remote working directory. Close session, verify SSH connection terminates cleanly.

### Tests for User Story 5 (Backend MANDATORY) ⚠️

- [ ] T073 [P] [US5] Integration test for SSH connection in tests/integration/ssh_tests.rs (requires test SSH server, verify connect_ssh succeeds)
- [ ] T074 [P] [US5] Unit test for SSH auth types in tests/integration/ssh_tests.rs (test password auth, test key auth)
- [ ] T075 [P] [US5] Integration test for SSH session isolation in tests/integration/ssh_tests.rs (create SSH session, verify LocalPTY sessions unaffected)

### Implementation for User Story 5

- [ ] T076 [US5] Add thrussh dependency to src-tauri/Cargo.toml (thrussh 0.21, thrussh-keys 0.21)
- [ ] T077 [US5] Implement SSHConnectionConfig entity in src-tauri/src/terminal/mod.rs (host, port, username, auth_type enum, password Option, private_key_path Option)
- [ ] T078 [US5] Implement SSHPTY struct in src-tauri/src/terminal/ssh.rs (wrap thrussh Session and Channel, implement PtyProcess trait)
- [ ] T079 [US5] Implement SSHPTY::write in src-tauri/src/terminal/ssh.rs (forward to channel.data())
- [ ] T080 [US5] Implement SSHPTY::read in src-tauri/src/terminal/ssh.rs (read from channel, handle EOF)
- [ ] T081 [US5] Implement SSHPTY::resize in src-tauri/src/terminal/ssh.rs (send window-change request via channel)
- [ ] T082 [US5] Implement SSHPTY::kill in src-tauri/src/terminal/ssh.rs (close channel, disconnect session)
- [ ] T083 [US5] Implement connect_ssh command in src-tauri/src/commands/ssh.rs (parse SSHConnectionConfig, spawn SSHPTY, create session with is_remote=true, remote_host set)
- [ ] T084 [US5] Implement SSH connection timeout in src-tauri/src/terminal/ssh.rs (use tokio::time::timeout with 3 second duration per PERF-007)
- [ ] T085 [US5] Add SSH error handling in src-tauri/src/commands/ssh.rs (map thrussh errors to user-friendly messages: "Connection refused", "Authentication failed", "Connection timeout")
- [ ] T086 [US5] Implement session:connected event in src-tauri/src/commands/ssh.rs (emit event on success or failure with message field)
- [ ] T087 [US5] Add SSH tracing instrumentation in src-tauri/src/commands/ssh.rs (log connection attempts with host, port, username)
- [ ] T088 [US5] Implement password security in src-tauri/src/commands/ssh.rs (never log passwords, zero-out password String after use)

---

## Phase 8: User Story 6 - Broadcast Input (Priority: P2)

**Goal**: Send same command to all panes in a session simultaneously

**Independent Test**: Enable split-pane mode (2 panes). Type `uptime` in broadcast input field. Verify command executes in both panes simultaneously. Type `echo "test"` in broadcast, verify "test" appears in both pane outputs. Create 4 panes, broadcast `ls -la`, verify each pane shows its own directory listing.

### Tests for User Story 6 (Backend MANDATORY) ⚠️

- [ ] T089 [P] [US6] Integration test for broadcast in tests/integration/terminal_tests.rs (create 2-pane session, broadcast input, verify both panes receive)
- [ ] T090 [P] [US6] Integration test for broadcast with hung pane in tests/integration/terminal_tests.rs (simulate hung pane, verify other panes continue)

### Implementation for User Story 6

- [ ] T091 [US6] Implement broadcast_input command in src-tauri/src/commands/terminal.rs (lookup session, iterate session.panes, call pty.write() on each, collect errors)
- [ ] T092 [US6] Add error handling for broadcast failures in src-tauri/src/commands/terminal.rs (if one pane fails, continue with others, return aggregated errors)
- [ ] T093 [US6] Implement broadcast validation in src-tauri/src/commands/terminal.rs (verify session has at least 1 active pane, return Err("No active panes") if none)
- [ ] T094 [US6] Add tracing for broadcast operations in src-tauri/src/commands/terminal.rs (log broadcast with session_id, pane_count, input length)
- [ ] T095 [US6] Implement timeout for broadcast in src-tauri/src/commands/terminal.rs (use tokio::time::timeout with 50ms limit per PERF-008)

---

## Phase 9: User Story 7 - Terminal Settings Customization (Priority: P2)

**Goal**: Allow users to customize terminal appearance (font, cursor, theme, opacity) with hot-reload

**Independent Test**: Open settings dialog. Change font size from 12 to 16. Verify all terminal panes immediately update. Change cursor style to "block". Verify new panes use block cursor. Close and reopen app. Verify settings persisted.

### Tests for User Story 7 (Backend MANDATORY) ⚠️

- [ ] T096 [P] [US7] Unit test for settings persistence in tests/integration/session_tests.rs (update settings, write to file, read back, verify matches)
- [ ] T097 [P] [US7] Integration test for settings hot-reload in tests/integration/session_tests.rs (update settings, verify event emitted)

### Implementation for User Story 7

- [ ] T098 [US7] Implement TerminalSettings entity in src-tauri/src/terminal/mod.rs (font_size, font_family, cursor_style enum, cursor_blink, scrollback, bell_sound, copy_on_select, word_wrap, ligatures, opacity u8)
- [ ] T099 [US7] Implement Default trait for TerminalSettings in src-tauri/src/terminal/mod.rs (font_size: 14, JetBrains Mono font, Block cursor, blink: true, scrollback: 10000, opacity: 100)
- [ ] T100 [US7] Implement settings file storage in src-tauri/src/storage/config.rs (define SETTINGS_FILE path: $CONFIG_DIR/arktermux/settings.json)
- [ ] T101 [US7] Implement get_settings command in src-tauri/src/commands/settings.rs (read settings.json or return Default if missing)
- [ ] T102 [US7] Implement update_settings command in src-tauri/src/commands/settings.rs (merge partial update with current settings, validate ranges: font_size 8-72, opacity 0-100, atomic write to file)
- [ ] T103 [US7] Implement settings validation in src-tauri/src/commands/settings.rs (return Err("Invalid font size") if < 8 or > 72, return Err("Invalid opacity") if < 0 or > 100)
- [ ] T104 [US7] Implement settings:updated event in src-tauri/src/commands/settings.rs (emit event after update with source: "user" field)
- [ ] T105 [US7] Add file watcher for settings hot-reload in src-tauri/src/main.rs (use notify crate, watch settings.json for modifications, emit settings:updated with source: "hot_reload")
- [ ] T106 [US7] Add tracing for settings operations in src-tauri/src/commands/settings.rs (log updates with changed fields)
- [ ] T107 [US7] Store TerminalSettings in TerminalManager in src-tauri/src/terminal/manager.rs (add settings field, initialize from file on init, provide get_settings() method)

---

## Phase 10: User Story 8 - Command History and Search (Priority: P3)

**Goal**: Maintain command history per pane and support search by query string

**Independent Test**: Execute `git status`, `git pull`, `ls -la`. Press Ctrl+F, search "git". Verify results show both git commands. Select `git pull`, verify command re-executes. Close and reopen app, search "git", verify previous session commands appear.

### Tests for User Story 8 (Backend MANDATORY) ⚠️

- [ ] T108 [P] [US8] Unit test for command history in tests/integration/terminal_tests.rs (execute commands, retrieve history, verify order)
- [ ] T109 [P] [US8] Unit test for history search in tests/integration/terminal_tests.rs (add commands, search by query, verify filtering)

### Implementation for User Story 8

- [ ] T110 [US8] Implement CommandBlock entity in src-tauri/src/terminal/mod.rs (id ULID, command String, output Vec<String>, status enum, timestamp u64, exit_code Option<i32>)
- [ ] T111 [US8] Add history field to TerminalPaneInternal in src-tauri/src/terminal/manager.rs (Vec<CommandBlock> with 1000 command max limit)
- [ ] T112 [US8] Implement command tracking in src-tauri/src/terminal/manager.rs (parse newline from PTY output, create CommandBlock on command start, update status on exit)
- [ ] T113 [US8] Implement get_command_history command in src-tauri/src/commands/terminal.rs (lookup pane, return pane.history Vec, optional limit parameter)
- [ ] T114 [US8] Implement search_history command in src-tauri/src/commands/terminal.rs (iterate all panes in all sessions, filter CommandBlock.command by query string, collect matches)
- [ ] T115 [US8] Implement history LRU eviction in src-tauri/src/terminal/manager.rs (when history.len() > 1000, remove oldest CommandBlock using truncate())
- [ ] T116 [US8] Add tracing for history operations in src-tauri/src/commands/terminal.rs (log history retrieval with pane_id, command count)

---

## Phase 11: User Story 9 - Git Status Integration (Priority: P3)

**Goal**: Query Git repository status (branch, modified files, staged files)

**Independent Test**: Navigate to Git repository. Press Ctrl+G. Verify Git panel shows current branch name. Modify a file. Verify Git panel shows file in "Modified" list. Stage file with `git add`. Verify file moves to "Staged" list.

### Tests for User Story 9 (Backend MANDATORY) ⚠️

- [ ] T117 [P] [US9] Integration test for Git status in tests/integration/git_tests.rs (navigate to Git repo, call get_git_status, verify branch and files)
- [ ] T118 [P] [US9] Unit test for non-Git directory in tests/integration/git_tests.rs (call get_git_status in /tmp, verify returns null)

### Implementation for User Story 9

- [ ] T119 [US9] Implement GitStatus entity in src-tauri/src/terminal/mod.rs (branch String, ahead usize, behind usize, modified Vec<String>, staged Vec<String>, untracked Option<Vec<String>>)
- [ ] T120 [US9] Implement get_git_status command in src-tauri/src/commands/session.rs (accept optional path parameter, run `git status --porcelain`, parse output, populate GitStatus struct)
- [ ] T121 [US9] Implement Git status parsing in src-tauri/src/commands/session.rs (parse porcelain output: M = modified, A = staged, ?? = untracked, extract branch from `git rev-parse --abbrev-ref HEAD`)
- [ ] T122 [US9] Add error handling for missing Git in src-tauri/src/commands/session.rs (return Err("Git not found") if `git` executable not in PATH)
- [ ] T123 [US9] Return null for non-Git directories in src-tauri/src/commands/session.rs (if `git rev-parse` fails, return Ok(None) instead of error)
- [ ] T124 [US9] Add tracing for Git operations in src-tauri/src/commands/session.rs (log git status queries with path, branch name)

---

## Phase 12: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T125 [P] Verify all error messages are actionable in src-tauri/src/commands/ (check each Err() return includes context or suggested fix)
- [ ] T126 [P] Add performance metrics collection in src-tauri/src/terminal/manager.rs (track input latency ms, output latency ms, memory usage MB, CPU usage % per session/pane)
- [ ] T127 [P] Implement performance:metrics event in src-tauri/src/terminal/manager.rs (emit event every 10 seconds with metrics for all active panes)
- [ ] T128 [P] Add error:pty event emission in src-tauri/src/terminal/pty.rs (emit on PTY read/write failures with recoverable bool field)
- [ ] T129 [P] Add error:ssh event emission in src-tauri/src/terminal/ssh.rs (emit on SSH channel failures)
- [ ] T130 [P] Implement structured logging fields in src-tauri/src/terminal/manager.rs (add session_id, pane_id to all log records via tracing::span!)
- [ ] T131 [P] Create quickstart documentation validation in docs/ (verify quickstart.md commands work end-to-end)
- [ ] T132 [P] Run all contract tests with cargo test --test contract_tests (verify IPC command signatures match contracts/ipc-commands.md)
- [ ] T133 [P] Run all integration tests with cargo test --test integration_tests (verify end-to-end user journeys)
- [ ] T134 Performance test: verify input latency < 8ms in tests/integration/terminal_tests.rs (measure time from send_input to terminal:output event)
- [ ] T135 Performance test: verify output latency < 16ms in tests/integration/terminal_tests.rs (measure time from PTY output to event emit)
- [ ] T136 Performance test: verify memory overhead < 20MB per pane in tests/integration/terminal_tests.rs (spawn 10 panes, measure RSS)
- [ ] T137 [P] Update src-tauri/src/lib.rs to register all commands in tauri::Builder::invoke_handler (verify all 22 commands from contract registered)
- [ ] T138 [P] Validate constitution compliance in .specify/memory/constitution.md (verify all 7 principles checked in plan.md Constitution Check)
- [ ] T139 [P] Add UTF-8 encoding test in tests/integration/terminal_tests.rs (send Chinese characters and emojis, verify round-trip)
- [ ] T140 [P] Test PTY resize behavior in tests/integration/terminal_tests.rs (spawn process, resizePTY, verify stty settings updated)
- [ ] T141 Final integration test: run full MVP workflow in tests/integration/session_tests.rs (create session, execute commands, split panes, create tabs, close all, verify no resource leaks)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-11)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)
- **Polish (Phase 12)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational (Phase 2) - May integrate with US1 but should be independently testable
- **User Story 3 (P1)**: Can start after Foundational (Phase 2) - May integrate with US1/US2 but should be independently testable
- **User Story 4 (P2)**: Can start after Foundational (Phase 2) - Depends on US1 (needs sessions to save)
- **User Story 5 (P2)**: Can start after Foundational (Phase 2) - No dependencies on other stories (independent SSH client)
- **User Story 6 (P2)**: Depends on US2 (requires multi-pane support)
- **User Story 7 (P2)**: Depends on US1 (requires active panes to apply settings)
- **User Story 8 (P3)**: Depends on US1 (requires command execution to generate history)
- **User Story 9 (P3)**: Depends on US1 (requires panes with working directories)

### Within Each User Story

- **Backend (Rust)**: Tests MUST be written and FAIL before implementation (Test-First NON-NEGOTIABLE)
- **Frontend (React)**: Tests optional - if included, write before implementation
- Models/Entities before services
- Services before commands
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- All tests for a user story marked [P] can run in parallel
- Entities within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task T018: Contract test for initialize
Task T019: Contract test for create_session
Task T020: Contract test for send_input
Task T021: Integration test for local PTY spawn
Task T022: Integration test for PTY cleanup
Task T023: Unit test for shell detection
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently (launch app, type commands, verify output)
5. Deploy/demo if ready

**MVP Success Criteria**:
- Local shell executes commands (`ls`, `echo`, `cd`)
- Output streams in real-time
- Ctrl+C interrupts processes
- Closing pane terminates PTY cleanly

### Incremental Delivery (Recommended)

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Add User Story 4 → Test independently → Deploy/Demo
6. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Local Terminal)
   - Developer B: User Story 2 (Multi-Pane) - starts after US1 partly done
   - Developer C: User Story 3 (Tabs) - starts after US1 partly done
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- **Backend tests MUST fail before implementing** (Test-First NON-NEGOTIABLE)
- Frontend tests optional - use judgment based on complexity
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- All Rust backend changes must pass `cargo test` before commit (constitution requirement)
- Verify performance budgets after each story: input < 8ms, output < 16ms, memory < 20MB per pane

---

## Summary

**Total Tasks**: 141
**Tasks per User Story**:
- Setup: 7 tasks
- Foundational: 10 tasks
- US1 (Local Terminal): 25 tasks (including 6 tests)
- US2 (Multi-Pane): 9 tasks (including 2 tests)
- US3 (Tabs): 6 tasks (including 2 tests)
- US4 (Persistence): 10 tasks (including 3 tests)
- US5 (SSH): 13 tasks (including 3 tests)
- US6 (Broadcast): 5 tasks (including 2 tests)
- US7 (Settings): 10 tasks (including 2 tests)
- US8 (History): 7 tasks (including 2 tests)
- US9 (Git): 6 tasks (including 2 tests)
- Polish: 17 tasks

**Parallel Opportunities**: 65 tasks marked [P] can run in parallel

**MVP Scope**: Phases 1-3 (Setup + Foundational + User Story 1) = 42 tasks
- Delivers: Local terminal execution with basic process control
- Independent test: Launch app, type `ls -la`, see output

**Testing Requirements**:
- Rust Backend: 29 mandatory tests (Test-First per constitution)
- React Frontend: 0 tests (optional, not included)

**Critical Path**: Setup → Foundational → US1 → US2 → US3 → US4 → US5 → US6 → US7 → US8 → US9 → Polish
