/**
 * Tauri Terminal Service Implementation
 * Bridges frontend with Tauri/Rust backend
 *
 * NOTE: This is a placeholder implementation.
 * Replace with actual Tauri invoke calls when integrating with backend.
 */

import { ITerminalService, CommandCallback, SessionEventCallback } from "./terminal-service";
import {
  TerminalSession,
  SSHConnectionConfig,
  CommandBlock,
  TerminalSettings,
  TerminalTab,
  GitStatus,
  DEFAULT_TERMINAL_SETTINGS,
} from "./types";

// Type for Tauri's invoke function
type TauriInvoke = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;

// Check if running in Tauri environment
function isTauriEnvironment(): boolean {
  return typeof window !== "undefined" && "__TAURI__" in window;
}

// Get Tauri invoke function dynamically
async function getTauriInvoke(): Promise<TauriInvoke | null> {
  console.log("[getTauriInvoke] Checking Tauri environment...");
  console.log("[getTauriInvoke] window.__TAURI__ exists:", typeof window !== "undefined" && "__TAURI__" in window);

  if (!isTauriEnvironment()) {
    console.log("[getTauriInvoke] Not in Tauri environment");
    return null;
  }

  try {
    // Tauri 1.x: Must use static import from @tauri-apps/api
    // Dynamic imports don't work well in Tauri 1.x
    console.log("[getTauriInvoke] Attempting to import @tauri-apps/api...");

    // Use require for Tauri 1.x compatibility
    const tauri = await import("@tauri-apps/api");
    console.log("[getTauriInvoke] Successfully imported @tauri-apps/api");
    console.log("[getTauriInvoke] Available exports:", Object.keys(tauri));

    if (tauri.invoke) {
      console.log("[getTauriInvoke] Found tauri.invoke");
      return tauri.invoke as TauriInvoke;
    }

    console.error("[getTauriInvoke] tauri.invoke not found in exports");
    return null;
  } catch (error) {
    console.error("[getTauriInvoke] Failed to import @tauri-apps/api:", error);
    return null;
  }
}

export class TauriTerminalService implements ITerminalService {
  private invoke: TauriInvoke | null = null;
  private eventListeners: SessionEventCallback[] = [];
  private unlistenFns: (() => void)[] = [];
  private initialized = false;

  // ============ Lifecycle ============

  async initialize(): Promise<void> {
    if (this.initialized) return;

    console.log("[TauriTerminalService] Starting initialization...");

    this.invoke = await getTauriInvoke();

    if (!this.invoke) {
      console.warn("[TauriTerminalService] Tauri invoke not available, falling back to mock behavior");
      return;
    }

    console.log("[TauriTerminalService] Tauri invoke obtained successfully");

    // Setup event listeners
    await this.setupEventListeners();
    console.log("[TauriTerminalService] Event listeners setup complete");

    // Call backend initialize command to create default session
    try {
      console.log("[TauriTerminalService] Calling backend 'initialize' command...");
      const defaultSession = await this.invoke<TerminalSession>("initialize");
      console.log("[TauriTerminalService] Default session created:", defaultSession.id);
    } catch (error) {
      console.error("[TauriTerminalService] Failed to initialize backend:", error);
    }

    this.initialized = true;
    console.log("[TauriTerminalService] Initialized with real PTY backend");
  }

  async dispose(): Promise<void> {
    // Cleanup event listeners
    this.unlistenFns.forEach(fn => fn());
    this.unlistenFns = [];
    this.eventListeners = [];
    this.initialized = false;
    console.log("[TauriTerminalService] Disposed");
  }

  isBackendAvailable(): boolean {
    return this.invoke !== null;
  }

  private async setupEventListeners(): Promise<void> {
    if (!isTauriEnvironment()) return;

    try {
      console.log("[setupEventListeners] Setting up event listeners...");
      // Tauri 1.x: Must import from @tauri-apps/api
      const tauriEvent = await import("@tauri-apps/api/event");
      console.log("[setupEventListeners] Imported @tauri-apps/api/event");

      const listen = tauriEvent.listen;
      console.log("[setupEventListeners] Got listen function:", typeof listen);

      // Listen for terminal output events
      const unlistenOutput = await listen(
        "terminal:output",
        (event: { payload: { sessionId: string; data: string } }) => {
          this.emitEvent({ sessionId: event.payload.sessionId, data: event.payload.data });
        }
      );
      this.unlistenFns.push(unlistenOutput as () => void);
      console.log("[setupEventListeners] Listening to terminal:output");

      // Listen for terminal exit events
      const unlistenExit = await listen(
        "terminal:exit",
        (event: { payload: { sessionId: string; exitCode: number } }) => {
          this.emitEvent({
            sessionId: event.payload.sessionId,
            data: { type: "exit", exitCode: event.payload.exitCode }
          });
        }
      );
      this.unlistenFns.push(unlistenExit as () => void);
      console.log("[setupEventListeners] Listening to terminal:exit");

    } catch (error) {
      console.error("[TauriTerminalService] Failed to setup event listeners:", error);
    }
  }

  // ============ Session Management ============

  async getSessions(): Promise<TerminalSession[]> {
    if (!this.invoke) return [];
    return this.invoke("get_sessions");
  }

  async createSession(name?: string): Promise<TerminalSession> {
    if (!this.invoke) throw new Error("Tauri not available");
    return this.invoke("create_session", { name });
  }

  async connectSSH(config: SSHConnectionConfig): Promise<TerminalSession> {
    if (!this.invoke) throw new Error("Tauri not available");
    return this.invoke("connect_ssh", { config });
  }

  async closeSession(sessionId: string): Promise<void> {
    if (!this.invoke) return;
    await this.invoke("close_session", { sessionId });
  }

  async renameSession(sessionId: string, name: string): Promise<void> {
    if (!this.invoke) return;
    await this.invoke("rename_session", { sessionId, name });
  }

  // ============ Pane Management ============

  async createPane(sessionId: string, name?: string): Promise<string> {
    if (!this.invoke) throw new Error("Tauri not available");
    return this.invoke("create_pane", { sessionId, name });
  }

  async closePane(sessionId: string, paneId: string): Promise<void> {
    if (!this.invoke) return;
    await this.invoke("close_pane", { sessionId, paneId });
  }

  // ============ Command Execution ============

  async executeCommand(
    sessionId: string,
    paneId: string,
    command: string,
    onOutput?: CommandCallback
  ): Promise<CommandBlock> {
    if (!this.invoke) throw new Error("Tauri not available");
    
    // TODO: Setup streaming output via events if onOutput provided
    return this.invoke("execute_command", { sessionId, paneId, command });
  }

  async sendInput(sessionId: string, paneId: string, input: string): Promise<void> {
    if (!this.invoke) return;
    await this.invoke("send_input", { sessionId, paneId, input });
  }

  async sendInterrupt(sessionId: string, paneId: string): Promise<void> {
    if (!this.invoke) return;
    await this.invoke("send_interrupt", { sessionId, paneId });
  }

  // ============ History ============

  async getCommandHistory(sessionId: string): Promise<CommandBlock[]> {
    if (!this.invoke) return [];
    return this.invoke("get_command_history", { sessionId });
  }

  async clearHistory(sessionId: string): Promise<void> {
    if (!this.invoke) return;
    await this.invoke("clear_history", { sessionId });
  }

  async searchHistory(query: string): Promise<CommandBlock[]> {
    if (!this.invoke) return [];
    return this.invoke("search_history", { query });
  }

  // ============ Tabs ============

  async getTabs(): Promise<TerminalTab[]> {
    if (!this.invoke) return [];
    return this.invoke("get_tabs");
  }

  async createTab(name?: string): Promise<TerminalTab> {
    if (!this.invoke) throw new Error("Tauri not available");
    return this.invoke("create_tab", { name });
  }

  async closeTab(tabId: string): Promise<void> {
    if (!this.invoke) return;
    await this.invoke("close_tab", { tabId });
  }

  async renameTab(tabId: string, name: string): Promise<void> {
    if (!this.invoke) return;
    await this.invoke("rename_tab", { tabId, name });
  }

  // ============ Settings ============

  async getSettings(): Promise<TerminalSettings> {
    if (!this.invoke) return { ...DEFAULT_TERMINAL_SETTINGS };
    return this.invoke("get_settings");
  }

  async updateSettings(settings: Partial<TerminalSettings>): Promise<void> {
    if (!this.invoke) return;
    await this.invoke("update_settings", { settings });
  }

  // ============ Git Integration ============

  async getGitStatus(path?: string): Promise<GitStatus | null> {
    if (!this.invoke) return null;
    return this.invoke("get_git_status", { path });
  }

  // ============ File System ============

  async getCurrentDirectory(sessionId: string, paneId: string): Promise<string> {
    if (!this.invoke) return "~";
    return this.invoke("get_current_directory", { sessionId, paneId });
  }

  async changeDirectory(sessionId: string, paneId: string, path: string): Promise<void> {
    if (!this.invoke) return;
    await this.invoke("change_directory", { sessionId, paneId, path });
  }

  // ============ Events ============

  onSessionEvent(callback: SessionEventCallback): () => void {
    this.eventListeners.push(callback);
    return () => {
      this.eventListeners = this.eventListeners.filter(cb => cb !== callback);
    };
  }

  // ============ Private Helpers ============

  private emitEvent(event: { sessionId: string; data: any }): void {
    this.eventListeners.forEach(cb => cb(event));
  }
}

/**
 * Create a new Tauri Terminal Service instance
 */
export function createTauriTerminalService(): ITerminalService {
  return new TauriTerminalService();
}
