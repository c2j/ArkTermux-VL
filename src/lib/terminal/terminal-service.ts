/**
 * Terminal Service Interface
 * Abstract interface that can be implemented by Mock or Tauri backends
 */

import {
  TerminalSession,
  SSHConnectionConfig,
  CommandBlock,
  WorkflowPane,
  TerminalSettings,
  TerminalTab,
  GitStatus,
} from "./types";

export type CommandCallback = (output: string) => void;
export type SessionEventCallback = (event: { sessionId: string; data: any }) => void;

/**
 * Abstract Terminal Service Interface
 * Implement this interface for different backends (Mock, Tauri, WebSocket, etc.)
 */
export interface ITerminalService {
  // ============ Lifecycle ============
  
  /** Initialize the service */
  initialize(): Promise<void>;
  
  /** Cleanup resources */
  dispose(): Promise<void>;
  
  /** Check if using real backend (Tauri) or mock */
  isBackendAvailable(): boolean;

  // ============ Session Management ============
  
  /** Get all sessions */
  getSessions(): Promise<TerminalSession[]>;
  
  /** Create a new local session */
  createSession(name?: string): Promise<TerminalSession>;
  
  /** Connect to a remote host via SSH */
  connectSSH(config: SSHConnectionConfig): Promise<TerminalSession>;
  
  /** Close a session */
  closeSession(sessionId: string): Promise<void>;
  
  /** Rename a session */
  renameSession(sessionId: string, name: string): Promise<void>;

  // ============ Pane Management ============
  
  /** Create a new pane in a session */
  createPane(sessionId: string, name?: string): Promise<string>;
  
  /** Close a pane */
  closePane(sessionId: string, paneId: string): Promise<void>;

  // ============ Command Execution ============
  
  /** Execute a command in a session/pane */
  executeCommand(
    sessionId: string,
    paneId: string,
    command: string,
    onOutput?: CommandCallback
  ): Promise<CommandBlock>;
  
  /** Send input to a running process */
  sendInput(sessionId: string, paneId: string, input: string): Promise<void>;
  
  /** Send interrupt signal (Ctrl+C) */
  sendInterrupt(sessionId: string, paneId: string): Promise<void>;

  // ============ History ============
  
  /** Get command history for a session */
  getCommandHistory(sessionId: string): Promise<CommandBlock[]>;
  
  /** Clear command history */
  clearHistory(sessionId: string): Promise<void>;
  
  /** Search command history */
  searchHistory(query: string): Promise<CommandBlock[]>;

  // ============ Tabs ============
  
  /** Get all tabs */
  getTabs(): Promise<TerminalTab[]>;
  
  /** Create a new tab */
  createTab(name?: string): Promise<TerminalTab>;
  
  /** Close a tab */
  closeTab(tabId: string): Promise<void>;
  
  /** Rename a tab */
  renameTab(tabId: string, name: string): Promise<void>;

  // ============ Settings ============
  
  /** Get terminal settings */
  getSettings(): Promise<TerminalSettings>;
  
  /** Update terminal settings */
  updateSettings(settings: Partial<TerminalSettings>): Promise<void>;

  // ============ Git Integration ============
  
  /** Get git status for current directory */
  getGitStatus(path?: string): Promise<GitStatus | null>;

  // ============ File System ============
  
  /** Get current working directory */
  getCurrentDirectory(sessionId: string, paneId: string): Promise<string>;
  
  /** Change directory */
  changeDirectory(sessionId: string, paneId: string, path: string): Promise<void>;

  // ============ Events ============
  
  /** Subscribe to session events */
  onSessionEvent(callback: SessionEventCallback): () => void;
}

/**
 * Service factory type for creating terminal services
 */
export type TerminalServiceFactory = () => ITerminalService;
