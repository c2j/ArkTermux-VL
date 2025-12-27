# Feature Specification: Rust Tauri 1.8 Backend Implementation

**Feature Branch**: `001-rust-backend`
**Created**: 2025-12-25
**Status**: Draft
**Input**: User description: "@docs/req.md @docs/design.md @docs/IPC.md 请参考三份文档，以及当前已经实现的界面原型，实现基于rust tauri 1.8的后台"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Local Terminal Session Management (Priority: P1)

A developer opens ArkTermux and starts working in a local terminal. They need to execute shell commands, see output in real-time, navigate directories, and manage command history. The terminal should respond instantly to their typing and display command output without noticeable delay.

**Why this priority**: This is the core MVP functionality. Without local terminal execution, ArkTermux provides no value. The frontend prototype already exists but depends on mock data; implementing real backend enables actual terminal usage.

**Independent Test**: Can be tested by launching the application, typing commands in the terminal, and verifying that:
- Commands execute and produce output
- Output appears in real-time (streaming)
- Command history works with arrow keys
- Directory changes persist across commands

**Acceptance Scenarios**:

1. **Given** the application is launched, **When** user types `echo "Hello World"` and presses Enter, **Then** the command executes and "Hello World" appears in the terminal output
2. **Given** a terminal session is active, **When** user types `ls -la`, **Then** the current directory's file listing is displayed
3. **Given** multiple commands have been executed, **When** user presses Up Arrow, **Then** previous commands appear in reverse order
4. **Given** a command is running, **When** user presses Ctrl+C, **Then** the command is interrupted and control returns to the shell
5. **Given** the application is running, **When** user closes a terminal pane, **Then** the underlying process is cleanly terminated

---

### User Story 2 - Multi-Pane Split Terminal (Priority: P1)

A developer needs to run multiple commands simultaneously—perhaps a build server in one pane and tests in another. They split the terminal into 2 or 4 panes, execute different commands in each pane, and switch between them seamlessly. Each pane operates independently with its own session state.

**Why this priority**: Multi-tasking is a key differentiator from simple terminals. Heavy CLI users juggle multiple processes (builds, logs, REPLs). This feature delivers the core value proposition over basic terminals.

**Independent Test**: Can be tested by splitting the terminal into 2 panes and verifying:
- Each pane has its own independent session
- Commands execute simultaneously in both panes
- Output from one pane doesn't interfere with another
- Switching focus between panes works correctly

**Acceptance Scenarios**:

1. **Given** a single terminal pane is active, **When** user presses Ctrl+Shift+P, **Then** the layout switches to split-pane mode with two independent terminal sessions
2. **Given** split-pane mode is active, **When** user types `echo "pane 1"` in the left pane, **Then** output appears only in the left pane
3. **Given** split-pane mode is active, **When** user types `echo "pane 2"` in the right pane, **Then** output appears only in the right pane
4. **Given** two panes are active, **When** user switches focus from left to right pane, **Then** keyboard input goes to the right pane
5. **Given** a command is running in pane 1, **When** user switches to pane 2, **Then** the command in pane 1 continues running in the background

---

### User Story 3 - Tab Management (Priority: P1)

A developer is working on multiple projects and needs separate terminal contexts. They create multiple tabs, each with its own terminal session and working directory. They can switch between tabs, rename them for clarity, and close tabs when done.

**Why this priority**: Tabs are fundamental to terminal workflow. Without tabs, users must use multiple windows or lose context between tasks. Frontend already has tab UI; backend needs to support multiple independent sessions.

**Independent Test**: Can be tested by creating multiple tabs and verifying:
- Each tab has its own independent session state
- Switching tabs preserves each session's output and history
- Closing a tab terminates its session without affecting other tabs

**Acceptance Scenarios**:

1. **Given** the application is open, **When** user clicks the "+" button to create a new tab, **Then** a new independent terminal session is created
2. **Given** two tabs are open, **When** user switches from Tab 1 to Tab 2, **Then** Tab 2's session and output are displayed
3. **Given** Tab 1 is in `/home/user/project1` and Tab 2 is in `/home/user/project2`, **When** user switches tabs, **Then** each tab maintains its own working directory
4. **Given** three tabs are open, **When** user closes Tab 2, **Then** Tab 2's session terminates but Tabs 1 and 3 remain active

---

### User Story 4 - Session Persistence (Priority: P2)

A developer wants to save their current terminal setup (tabs, panes, working directories) so they can restore it later. They save the session, close the application, reopen it, and restore the exact same terminal state with all context intact.

**Why this priority**: Session persistence improves productivity by avoiding setup time. Not critical for MVP (users can restart terminals manually), but delivers significant convenience for daily workflows.

**Independent Test**: Can be tested by creating a multi-tab, multi-pane session, saving it, closing the app, reopening, and restoring:
- Saved sessions appear in the session list
- Restoring a session recreates the exact tab/pane layout
- Working directories are preserved
- Command history is preserved

**Acceptance Scenarios**:

1. **Given** a terminal session with 2 tabs and split-pane layout is active, **When** user clicks "Save Session" and names it "Dev Setup", **Then** the session configuration is stored
2. **Given** the application is reopened after closing, **When** user selects "Dev Setup" from saved sessions and clicks "Load", **Then** the exact tab/pane layout and working directories are restored
3. **Given** a saved session includes a working directory of `/home/user/projects`, **When** the session is restored, **Then** each pane starts in its saved working directory

---

### User Story 5 - SSH Remote Connection (Priority: P2)

A developer needs to execute commands on a remote server. They enter SSH connection details (host, port, username, authentication), connect to the remote host, and interact with the remote shell as if it were local. Output streams from the remote session in real-time.

**Why this priority**: SSH support is critical for DevOps workflows but can be added after local terminals work. Many developers work with remote servers daily. Frontend has SSH UI; backend needs SSH client implementation.

**Independent Test**: Can be tested by connecting to a test SSH server and verifying:
- Connection succeeds with correct credentials
- Remote shell commands execute and return output
- Output streams in real-time
- Session terminates cleanly on disconnect

**Acceptance Scenarios**:

1. **Given** the SSH connection dialog is open, **When** user enters host `example.com`, port `22`, username `user`, and password, **Then** a new SSH session connects to the remote host
2. **Given** an SSH session is active, **When** user types `ls -la`, **Then** the remote server's directory listing is displayed
3. **Given** an SSH session is active, **When** user types `pwd`, **Then** the remote server's current working directory is displayed
4. **Given** an SSH session is active, **When** user closes the tab or disconnects, **Then** the SSH connection terminates cleanly

---

### User Story 6 - Broadcast Input (Priority: P2)

A developer is running the same command on multiple servers or panes (e.g., deploying to production across 4 instances). They enable broadcast mode, type a command once, and see it execute simultaneously in all active panes. Each pane shows its own output independently.

**Why this priority**: Broadcast is a power-user feature for parallel operations. Not essential for MVP but valuable for DevOps workflows where commands must run across multiple environments simultaneously.

**Independent Test**: Can be tested by enabling broadcast mode and verifying:
- Typing in the broadcast input sends commands to all panes
- Each pane executes the command independently
- Output from each pane is displayed separately
- Individual panes can still be focused for non-broadcast commands

**Acceptance Scenarios**:

1. **Given** split-pane mode is active with 2 panes, **When** user types `uptime` in the broadcast input field, **Then** the command executes in both panes simultaneously
2. **Given** broadcast mode is active, **When** user types `echo "test"`, **Then** "test" appears in the output of both panes
3. **Given** 4 panes are active, **When** user broadcasts `ls -la`, **Then** each pane shows its own directory listing (possibly different if working directories differ)

---

### User Story 7 - Terminal Settings Customization (Priority: P2)

A developer wants to customize the terminal appearance and behavior. They open settings, change font size to 14, set cursor style to "block", enable cursor blinking, and switch to the "Dracula" theme. Changes apply immediately to all terminal panes.

**Why this priority**: Customization is important for user comfort but not critical for MVP. Users can work with defaults initially. Settings enhance the experience once core terminal functionality works.

**Independent Test**: Can be tested by changing settings and verifying:
- Settings persist across application restarts
- Changes apply immediately to all panes
- All settings options (font, cursor, theme, opacity) work correctly

**Acceptance Scenarios**:

1. **Given** the settings dialog is open, **When** user changes font size from 12 to 16, **Then** all terminal panes immediately display text at size 16
2. **Given** cursor style is set to "block", **When** user opens a new terminal pane, **Then** the cursor appears as a block
3. **Given** the user selects the "Dracula" theme, **When** they view any terminal pane, **Then** colors match the Dracula theme definition
4. **Given** user sets opacity to 90%, **When** they view the terminal, **Then** the background is 90% opaque (10% transparent)

---

### User Story 8 - Command History and Search (Priority: P3)

A developer remembers running a command for Git operations a few hours ago but forgot the exact syntax. They open the search dialog, type "git", and see a list of previous Git commands. They select one and it executes again.

**Why this priority**: History and search are convenience features. Users can manually retype commands or use shell history (arrow keys) initially. Search enhances productivity but is not MVP-critical.

**Independent Test**: Can be tested by executing commands, then searching and verifying:
- Command history is preserved across sessions
- Search filters commands by query
- Selecting a past command re-executes it

**Acceptance Scenarios**:

1. **Given** the user has executed `git status`, `git pull`, and `ls -la`, **When** user presses Ctrl+F and searches for "git", **Then** the search results show both `git status` and `git pull`
2. **Given** search results are displayed, **When** user selects `git pull` from the list, **Then** the command executes again
3. **Given** the application is closed and reopened, **When** user searches command history, **Then** previous sessions' commands appear in results

---

### User Story 9 - Git Status Integration (Priority: P3)

A developer working in a Git repository wants to quickly see which files have changed. They press Ctrl+G to open the Git status panel, which shows the current branch, modified files, and staged changes. This helps them track changes without leaving the terminal.

**Why this priority**: Git integration is a nice-to-have productivity booster. Users can run `git status` manually in the terminal initially. This feature adds convenience but is not essential for MVP.

**Independent Test**: Can be tested by navigating to a Git repository and verifying:
- Git panel shows current branch name
- Modified files are listed
- Staged files are listed separately

**Acceptance Scenarios**:

1. **Given** the user is in a Git repository on branch `feature-auth`, **When** they press Ctrl+G, **Then** the Git panel displays "Branch: feature-auth"
2. **Given** the user has modified `index.ts` and `app.tsx`, **When** they open the Git panel, **Then** both files appear in the "Modified" list
3. **Given** the user has staged `index.ts`, **When** they open the Git panel, **Then** `index.ts` appears in the "Staged" list and `app.tsx` appears in "Modified"

---

### Edge Cases

- What happens when the user tries to close a terminal pane with a running process (e.g., `top`, `vim`, or a build server)? The system should prompt the user to confirm termination or send the process to the background.
- How does the system handle a shell command that produces massive output (e.g., `cat hugefile.log` or `find /`)? The backend should implement output rate limiting or pagination to prevent memory exhaustion.
- What happens when SSH connection is lost unexpectedly (network failure, server restart)? The system should detect disconnection, inform the user, and allow reconnection.
- How does the system handle special characters and Unicode (e.g., Chinese characters, emojis) in command input and output? The PTY layer must support UTF-8 encoding correctly.
- What happens when the user resizes the terminal window while a command is running? The PTY should receive a resize signal and adjust its output accordingly.
- How does the system handle simultaneous commands in broadcast mode if one pane's command hangs? Other panes should continue executing independently; the hung pane should timeout or allow cancellation.
- What happens when the system runs out of memory (e.g., too many terminal sessions with large output buffers)? The application should gracefully close inactive sessions or warn the user before crashing.
- How does the system handle authentication failures for SSH? The user should be prompted to retry with correct credentials or switch to key-based authentication.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST spawn local shell processes (e.g., bash, zsh, PowerShell) in PTY (pseudo-terminal) sessions
- **FR-002**: System MUST capture and stream process output to the frontend in real-time via IPC events
- **FR-003**: System MUST accept user keyboard input and send it to the PTY process for execution
- **FR-004**: System MUST maintain independent session state for each terminal pane (working directory, environment variables, command history)
- **FR-005**: System MUST support splitting a single tab into 2 or 4 independent terminal panes
- **FR-006**: System MUST support multiple tabs, each with its own session(s) and layout configuration
- **FR-007**: System MUST terminate PTY processes cleanly when panes or tabs are closed
- **FR-008**: System MUST send interrupt signals (e.g., SIGINT for Ctrl+C) to running processes
- **FR-009**: System MUST detect and notify the frontend when a process exits (including exit code)
- **FR-010**: System MUST persist session configurations (tabs, panes, working directories) to storage for later restoration
- **FR-011**: System MUST support loading previously saved sessions and recreating the exact tab/pane layout
- **FR-012**: System MUST support SSH client connections to remote hosts with password or key-based authentication
- **FR-013**: System MUST stream SSH session output in real-time, identical to local terminal behavior
- **FR-014**: System MUST support broadcast mode, sending the same command input to multiple panes simultaneously
- **FR-015**: System MUST store and retrieve terminal settings (font size, cursor style, theme, opacity, scrollback size)
- **FR-016**: System MUST persist command history for each session and support history search
- **FR-017**: System MUST query Git status (branch, modified files, staged files) for the current working directory
- **FR-018**: System MUST handle PTY resize events when the terminal window is resized
- **FR-019**: System MUST support UTF-8 encoding for international characters (Chinese, emojis, etc.)
- **FR-020**: System MUST log errors and performance metrics for debugging

### Key Entities

- **TerminalSession**: Represents a logical session (tab) containing one or more terminal panes. Attributes: unique ID, name, creation timestamp, list of panes, isRemote flag, remoteHost (if SSH).
- **TerminalPane**: Represents a single PTY process within a session. Attributes: unique ID, name, current working directory, process handle, command history, active status.
- **PTYProcess**: Abstract interface for a pseudo-terminal process, either local (shell) or remote (SSH). Attributes: input stream, output stream, process ID, exit code.
- **CommandBlock**: Represents a single executed command and its output. Attributes: unique ID, command string, output lines, status (success/error/running/pending), timestamp, exit code.
- **SavedSession**: Persisted session configuration. Attributes: ID, name, list of saved tabs (with layout and working directories), created timestamp, last updated timestamp.
- **TerminalSettings**: User-customizable terminal appearance and behavior. Attributes: font size, font family, cursor style (block/underline/bar), cursor blink, scrollback size, bell sound enabled, copy on select, word wrap, font ligatures, background opacity.
- **SSHConnectionConfig**: SSH connection parameters. Attributes: host, port, username, auth type (password/key), password (if applicable), private key path (if applicable).
- **GitStatus**: Git repository state. Attributes: current branch name, ahead/behind commit counts, list of modified files, list of staged files, list of untracked files.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can launch the application and execute commands in a local terminal within 2 seconds of application start
- **SC-002**: Users can run commands simultaneously in 4 independent terminal panes without interference between sessions
- **SC-003**: Users can create, switch between, and close at least 10 tabs without performance degradation
- **SC-004**: Users can save and restore a session with 3 tabs and split-pane layout in under 1 second
- **SC-005**: Users can connect to an SSH host and execute commands within 5 seconds of entering credentials
- **SC-006**: 95% of users can complete a multi-tab workflow (create tabs, split panes, execute commands, switch context) without errors on first attempt
- **SC-007**: The backend supports all terminal features currently exposed in the frontend prototype (local shells, split panes, tabs, settings, SSH UI placeholders)
- **SC-008**: Zero data loss occurs when saving/restoring sessions (all tabs, panes, and working directories preserved exactly)

### Performance Outcomes (if applicable to feature)

> **IMPORTANT**: For ArkTermux, performance IS a feature. If this feature impacts terminal latency, I/O, or responsiveness, include measurable performance criteria.

- **PERF-001**: Input latency (keystroke to PTY write) remains under 8ms during normal operation
- **PERF-002**: Output latency (PTY output to screen update) remains under 16ms (60fps) for commands producing up to 1000 lines of output
- **PERF-003**: Memory overhead per active terminal pane is under 20MB (with empty output buffer)
- **PERF-004**: Application startup time (to ready-to-use terminal) is under 500ms
- **PERF-005**: Session save operation completes in under 100ms for a session with 3 tabs
- **PERF-006**: Session restore operation completes in under 500ms for a session with 3 tabs
- **PERF-007**: SSH connection establishment completes in under 3 seconds (excluding authentication)
- **PERF-008**: Broadcast command propagation to 4 panes completes in under 50ms
