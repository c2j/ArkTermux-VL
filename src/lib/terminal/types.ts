/**
 * Terminal Types - Shared type definitions for terminal functionality
 * These types are used by both mock and Tauri implementations
 */

// ============ Session & Pane Types ============

export interface TerminalPane {
  id: string;
  name: string;
  active?: boolean;
}

export interface TerminalSession {
  id: string;
  name: string;
  panes: TerminalPane[];
  isRemote?: boolean;
  remoteHost?: string;
}

export interface SSHConnectionConfig {
  host: string;
  port: string;
  username: string;
  authType: "password" | "key";
  password?: string;
  privateKeyPath?: string;
}

// ============ Command & Output Types ============

export type CommandStatus = "success" | "error" | "running" | "pending";

export interface CommandBlock {
  id: string;
  command: string;
  output: string[];
  status: CommandStatus;
  timestamp?: string;
  exitCode?: number;
}

export interface CommandHistory {
  command: string;
  output: string[];
  timestamp?: string;
}

// ============ Workflow Pane Types ============

export interface WorkflowPane {
  id: string;
  command?: string;
  output: string[];
  currentDirectory?: string;
}

// ============ Settings Types ============

export interface TerminalSettings {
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

export const DEFAULT_TERMINAL_SETTINGS: TerminalSettings = {
  fontSize: 14,
  fontFamily: "JetBrains Mono",
  cursorStyle: "block",
  cursorBlink: true,
  scrollback: 10000,
  bellSound: false,
  copyOnSelect: true,
  wordWrap: false,
  ligatures: true,
  opacity: 100,
};

// ============ Tab Types ============

export interface TerminalTab {
  id: string;
  name: string;
}

// ============ Event Types (for Tauri integration) ============

export interface TerminalOutputEvent {
  sessionId: string;
  paneId: string;
  data: string;
}

export interface TerminalExitEvent {
  sessionId: string;
  paneId: string;
  exitCode: number;
}

export interface SessionConnectedEvent {
  sessionId: string;
  success: boolean;
  message?: string;
}

// ============ Mode Types ============

export type TerminalMode = "pure" | "workflow" | "debug";

// ============ Git Types (for debug panel) ============

export interface GitStatus {
  branch: string;
  ahead: number;
  behind: number;
  modified: string[];
  staged: string[];
  untracked?: string[];
}
