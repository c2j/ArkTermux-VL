# Implementation Plan: Rust Tauri 1.8 Backend Implementation

**Branch**: `001-rust-backend` | **Date**: 2025-12-25 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-rust-backend/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Implement a production-ready Rust backend using Tauri 1.8 to power ArkTermux, a modern desktop terminal emulator. The backend will handle PTY process management, SSH connections, session persistence, and real-time I/O streaming to the existing React frontend prototype. This implementation replaces the current mock terminal service with actual shell execution capabilities while maintaining < 16ms I/O latency and supporting multi-pane layouts, tabs, and cross-platform compatibility (macOS, Linux, Windows).

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: Rust 1.70+ (backend), TypeScript 5.8+ (frontend)
**Primary Dependencies**: Tauri 1.8.x, portable-pty, xterm.js 6.0+, React 18.3+, shadcn/ui
**Storage**: Configuration file (YAML/TOML/JSON), session state (in-memory)
**Testing**: cargo test (Rust backend - NON-NEGOTIABLE), Vitest (React frontend - optional)
**Target Platform**: macOS (Intel + Apple Silicon), Linux (Ubuntu/Fedora/Arch), Windows 10+
**Project Type**: Desktop application (Tauri - Rust backend + React frontend)
**Performance Goals**: < 16ms I/O latency (60fps), < 8ms input latency, < 500ms startup time
**Constraints**: < 100MB RSS baseline, < 1% CPU idle, < 50MB bundle size, Tauri 1.8.x locked
**Scale/Scope**: Single-user desktop application, 3+ concurrent terminal sessions

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Verify alignment with ArkTermux constitution (`.specify/memory/constitution.md`):

- **Performance First**: Does this feature meet latency budgets? (< 16ms I/O, < 8ms input)
  - [x] Latency impact assessed - Success criteria define < 8ms input, < 16ms output latency
  - [x] Async operations identified - portable-pty async interfaces, tokio runtime
  - [x] React optimization considered - Frontend already uses xterm.js efficiently

- **Minimal UI Clutter**: Are UI elements justified?
  - [x] Chrome minimized (tabs/sidebars optional) - Backend supports frontend UI design
  - [x] Keyboard-driven interaction prioritized - Ctrl+Shift+P, Ctrl+B, Ctrl+G shortcuts defined
  - [x] Screen real estate maximized (chrome < 10% viewport) - Frontend handles, backend enables

- **Customization**: Are behaviors configurable?
  - [x] Settings exposed in config file - TerminalSettings entity with file persistence
  - [x] Hot-reload considered - Settings update commands apply immediately
  - [x] Defaults minimal and sensible - Default theme, font size, cursor style defined

- **Multi-Task Support**: Does this enhance or enable multi-tasking?
  - [x] Session management considered - Multi-pane, multi-tab sessions fully supported
  - [x] Background process non-blocking - Async PTY operations, non-blocking IPC
  - [x] Keyboard-driven switching - Tab switching, pane switching, broadcast mode

- **Test-Driven Backend**: Rust backend correctness
  - [x] Test plan defined for backend code - Unit tests for all PTY operations
  - [x] Integration tests for Tauri IPC - Contract tests for all commands
  - [x] Regression tests for bug fixes - Test-first approach mandated

- **Observability**: Can users debug this feature?
  - [x] Logging strategy defined - tracing/tracing-subscriber for structured logging
  - [x] Performance metrics exposed - Latency tracking, memory monitoring
  - [x] Error messages actionable - All IPC commands return Result types with context

- **Tauri 1.8 Compatibility**: Cross-platform considerations
  - [x] Platform-specific behavior abstracted - portable-pty handles platform differences
  - [x] Fallbacks for missing platform features - Shell detection, default shell paths

**Constitution Gate Status**: ✅ PASSED - All principles aligned, no violations requiring justification

## Project Structure

### Documentation (this feature)

```text
specs/001-rust-backend/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
│   ├── ipc-commands.md  # Tauri IPC command signatures
│   └── events.md        # Event types for frontend-backend communication
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
# Tauri Desktop Application (ArkTermux structure)
src-tauri/
├── src/
│   ├── commands/           # Tauri IPC command handlers
│   │   ├── mod.rs
│   │   ├── session.rs      # Session/pane management commands
│   │   ├── terminal.rs     # PTY I/O commands
│   │   ├── settings.rs     # Settings persistence
│   │   └── ssh.rs          # SSH connection commands
│   ├── terminal/           # Terminal core logic
│   │   ├── mod.rs
│   │   ├── manager.rs      # TerminalManager (sessions/panes)
│   │   ├── pty.rs          # portable-pty wrapper
│   │   └── ssh.rs          # SSH client implementation
│   ├── storage/            # Persistence layer
│   │   ├── mod.rs
│   │   └── config.rs       # File-based config storage
│   ├── lib.rs              # Tauri setup, command registration
│   └── main.rs             # Application entry point
├── Cargo.toml
└── tauri.conf.json

src/                      # React frontend (already exists)
├── components/            # Terminal components (already exists)
├── contexts/              # React Context (already exists)
├── hooks/                 # Custom hooks (already exists)
├── lib/
│   └── terminal/          # Terminal service layer
│       ├── types.ts       # TypeScript interfaces
│       ├── terminal-service.ts       # Service interface
│       ├── mock-terminal-service.ts  # Mock (for development)
│       └── tauri-terminal-service.ts # Tauri IPC wrapper
└── pages/                 # Page components (already exists)

tests/
├── integration/           # Integration tests (Tauri IPC + backend)
│   ├── session_tests.rs
│   ├── terminal_tests.rs
│   └── ssh_tests.rs
└── contract/              # Contract tests (API boundaries)
    └── ipc_contract_tests.rs
```

**Structure Decision**: Tauri desktop application with Rust backend (`src-tauri/`) and React frontend (`src/`). Backend organized by domain (commands, terminal, storage) with integration tests in `tests/`. Frontend service layer (`src/lib/terminal/`) abstracts Tauri IPC calls.

## Complexity Tracking

> **No violations** - Constitution Check passed all gates. No complexity justifications required.
