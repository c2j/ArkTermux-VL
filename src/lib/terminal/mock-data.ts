/**
 * Mock Data for Terminal Demo
 * Contains sample data for demonstrating terminal functionality
 */

import {
  TerminalSession,
  CommandBlock,
  WorkflowPane,
  TerminalTab,
  GitStatus,
} from "./types";

// ============ Mock Sessions ============

export const MOCK_SESSIONS: TerminalSession[] = [
  {
    id: "session-local-1",
    name: "Local",
    panes: [
      { id: "pane-1", name: "main", active: true },
      { id: "pane-2", name: "logs" },
    ],
    isRemote: false,
  },
  {
    id: "session-remote-1",
    name: "prod.example.com",
    panes: [{ id: "pane-3", name: "shell" }],
    isRemote: true,
    remoteHost: "admin@prod.example.com:22",
  },
  {
    id: "session-remote-2",
    name: "dev.internal",
    panes: [{ id: "pane-4", name: "monitor" }],
    isRemote: true,
    remoteHost: "dev@dev.internal:22",
  },
];

// ============ Mock Command Blocks ============

export const MOCK_PURE_BLOCKS: CommandBlock[] = [
  {
    id: "block-1",
    command: "cargo run --release",
    output: [
      "Compiling arktermux v0.1.0 (0.00s)",
      "Finished release [optimized] target(s) in 1.23s",
      'Running `target/release/arktermux`',
      "",
      "[server] listening on http://127.0.0.1:8080",
      "",
      "2025-12-24 14:32:11 INFO  Request received from 127.0.0.1",
      "2025-12-24 14:32:12 INFO  Response sent 200 OK",
    ],
    status: "success",
    timestamp: "14:32:12",
  },
  {
    id: "block-2",
    command: "git status",
    output: [
      "On branch main",
      "Your branch is up to date with 'origin/main'.",
      "nothing to commit, working tree clean",
    ],
    status: "success",
    timestamp: "14:32:15",
  },
];

export const MOCK_DEBUG_BLOCKS: CommandBlock[] = [
  {
    id: "debug-1",
    command: "cargo test",
    output: [
      "Running 42 tests...",
      "test auth::login ... ok",
      "test auth::logout ... ok",
    ],
    status: "running",
    timestamp: "14:32:45",
  },
  {
    id: "debug-2",
    command: "yarn build",
    output: [
      "yarn run v1.22.19",
      "$ tsc && vite build",
      "error TS2322: Type 'string' is not assignable to type 'number'.",
      "  src/components/App.tsx:42:5",
    ],
    status: "error",
    timestamp: "14:31:20",
  },
];

// ============ Mock Workflow Panes ============

export const MOCK_WORKFLOW_PANES: WorkflowPane[] = [
  {
    id: "workflow-left",
    command: "npm run dev",
    output: [
      "> Vite dev server running...",
      "[Vite] Dev server running at http://localhost:5173",
      "[Vite] Ready in 423ms",
    ],
    currentDirectory: "~/arktermux",
  },
  {
    id: "workflow-right",
    command: "htop",
    output: [
      "CPU: ██░░░░░░░░ 18%",
      "MEM: ████░░░░░░ 62%",
      "Tasks: 312, running: 2",
    ],
    currentDirectory: "~/arktermux",
  },
];

// ============ Mock Tabs ============

export const MOCK_TABS: TerminalTab[] = [
  { id: "tab-1", name: "Tab1" },
  { id: "tab-2", name: "Tab2" },
  { id: "tab-3", name: "Tab3" },
];

// ============ Mock Git Status ============

export const MOCK_GIT_STATUS: GitStatus = {
  branch: "main",
  ahead: 1,
  behind: 0,
  modified: ["src/main.rs", "src/ui/mod.rs"],
  staged: [],
  untracked: ["temp.log"],
};

// ============ Mock Command Responses ============

export const MOCK_COMMAND_RESPONSES: Record<string, string[]> = {
  "ls": [
    "Cargo.toml",
    "Cargo.lock",
    "src/",
    "target/",
    "README.md",
  ],
  "ls -la": [
    "total 48",
    "drwxr-xr-x  12 user  staff   384 Dec 24 10:30 .",
    "drwxr-xr-x   5 user  staff   160 Dec 24 09:00 ..",
    "-rw-r--r--   1 user  staff  1234 Dec 24 10:30 Cargo.toml",
    "drwxr-xr-x   8 user  staff   256 Dec 24 10:30 src",
  ],
  "pwd": ["/Users/dev/arktermux"],
  "whoami": ["dev"],
  "date": [new Date().toLocaleString()],
  "echo hello": ["hello"],
  "clear": [],
};

/**
 * Get mock response for a command
 */
export function getMockCommandResponse(command: string): string[] {
  const trimmedCommand = command.trim().toLowerCase();
  
  // Check for exact match
  if (MOCK_COMMAND_RESPONSES[trimmedCommand]) {
    return MOCK_COMMAND_RESPONSES[trimmedCommand];
  }
  
  // Check for echo command
  if (trimmedCommand.startsWith("echo ")) {
    return [command.substring(5)];
  }
  
  // Check for cd command
  if (trimmedCommand.startsWith("cd ")) {
    return [];
  }
  
  // Default response
  return [`Executing: ${command}...`, "Command completed successfully."];
}
