/**
 * Mock Terminal Service Implementation
 * Used for demo/development when Tauri backend is not available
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
import {
  MOCK_SESSIONS,
  MOCK_PURE_BLOCKS,
  MOCK_TABS,
  MOCK_GIT_STATUS,
  getMockCommandResponse,
} from "./mock-data";

export class MockTerminalService implements ITerminalService {
  private sessions: TerminalSession[] = [];
  private commandHistory: Map<string, CommandBlock[]> = new Map();
  private tabs: TerminalTab[] = [];
  private settings: TerminalSettings = { ...DEFAULT_TERMINAL_SETTINGS };
  private eventListeners: SessionEventCallback[] = [];
  private initialized = false;

  // ============ Lifecycle ============

  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    // Load mock data
    this.sessions = [...MOCK_SESSIONS];
    this.tabs = [...MOCK_TABS];
    
    // Initialize history for first session
    this.commandHistory.set("session-local-1", [...MOCK_PURE_BLOCKS]);
    
    this.initialized = true;
    console.log("[MockTerminalService] Initialized with mock data");
  }

  async dispose(): Promise<void> {
    this.sessions = [];
    this.commandHistory.clear();
    this.tabs = [];
    this.eventListeners = [];
    this.initialized = false;
    console.log("[MockTerminalService] Disposed");
  }

  isBackendAvailable(): boolean {
    return false; // Mock service, no real backend
  }

  // ============ Session Management ============

  async getSessions(): Promise<TerminalSession[]> {
    return [...this.sessions];
  }

  async createSession(name?: string): Promise<TerminalSession> {
    const id = `session-${Date.now()}`;
    const session: TerminalSession = {
      id,
      name: name || `Session ${this.sessions.length + 1}`,
      panes: [{ id: `pane-${Date.now()}`, name: "main", active: true }],
      isRemote: false,
    };
    this.sessions.push(session);
    this.commandHistory.set(id, []);
    this.emitEvent({ sessionId: id, data: { type: "created", session } });
    return session;
  }

  async connectSSH(config: SSHConnectionConfig): Promise<TerminalSession> {
    // Simulate connection delay
    await this.delay(500);
    
    const id = `session-ssh-${Date.now()}`;
    const session: TerminalSession = {
      id,
      name: config.host,
      panes: [{ id: `pane-${Date.now()}`, name: "shell", active: true }],
      isRemote: true,
      remoteHost: `${config.username}@${config.host}:${config.port}`,
    };
    this.sessions.push(session);
    
    // Add connection message to history
    this.commandHistory.set(id, [{
      id: `block-${Date.now()}`,
      command: `ssh ${config.username}@${config.host} -p ${config.port}`,
      output: [
        `Connecting to ${config.host}...`,
        `Authenticating with ${config.authType}...`,
        `Connection established.`,
        `Welcome to ${config.host}`,
        `Last login: ${new Date().toLocaleString()}`,
      ],
      status: "success",
      timestamp: new Date().toLocaleTimeString("en-US", { hour12: false }),
    }]);
    
    this.emitEvent({ sessionId: id, data: { type: "connected", session } });
    return session;
  }

  async closeSession(sessionId: string): Promise<void> {
    this.sessions = this.sessions.filter(s => s.id !== sessionId);
    this.commandHistory.delete(sessionId);
    this.emitEvent({ sessionId, data: { type: "closed" } });
  }

  async renameSession(sessionId: string, name: string): Promise<void> {
    const session = this.sessions.find(s => s.id === sessionId);
    if (session) {
      session.name = name;
    }
  }

  // ============ Pane Management ============

  async createPane(sessionId: string, name?: string): Promise<string> {
    const session = this.sessions.find(s => s.id === sessionId);
    if (!session) throw new Error("Session not found");
    
    const paneId = `pane-${Date.now()}`;
    session.panes.push({
      id: paneId,
      name: name || `Pane ${session.panes.length + 1}`,
      active: false,
    });
    return paneId;
  }

  async closePane(sessionId: string, paneId: string): Promise<void> {
    const session = this.sessions.find(s => s.id === sessionId);
    if (session) {
      session.panes = session.panes.filter(p => p.id !== paneId);
    }
  }

  // ============ Command Execution ============

  async executeCommand(
    sessionId: string,
    paneId: string,
    command: string,
    onOutput?: CommandCallback
  ): Promise<CommandBlock> {
    const block: CommandBlock = {
      id: `block-${Date.now()}`,
      command,
      output: [],
      status: "running",
      timestamp: new Date().toLocaleTimeString("en-US", { hour12: false }),
    };

    // Get history for session
    let history = this.commandHistory.get(sessionId);
    if (!history) {
      history = [];
      this.commandHistory.set(sessionId, history);
    }
    history.push(block);

    // Simulate command execution with delay
    await this.delay(300);
    
    const output = getMockCommandResponse(command);
    block.output = output;
    block.status = "success";

    // Call output callback if provided
    if (onOutput) {
      output.forEach(line => onOutput(line));
    }

    return block;
  }

  async sendInput(sessionId: string, paneId: string, input: string): Promise<void> {
    // Mock: Just log the input
    console.log(`[Mock] Input to ${sessionId}/${paneId}: ${input}`);
  }

  async sendInterrupt(sessionId: string, paneId: string): Promise<void> {
    // Mock: Mark running commands as interrupted
    const history = this.commandHistory.get(sessionId);
    if (history) {
      const running = history.find(b => b.status === "running");
      if (running) {
        running.status = "error";
        running.output.push("^C");
      }
    }
  }

  // ============ History ============

  async getCommandHistory(sessionId: string): Promise<CommandBlock[]> {
    return this.commandHistory.get(sessionId) || [];
  }

  async clearHistory(sessionId: string): Promise<void> {
    this.commandHistory.set(sessionId, []);
  }

  async searchHistory(query: string): Promise<CommandBlock[]> {
    const allBlocks: CommandBlock[] = [];
    this.commandHistory.forEach(blocks => {
      allBlocks.push(...blocks.filter(b => 
        b.command.toLowerCase().includes(query.toLowerCase()) ||
        b.output.some(line => line.toLowerCase().includes(query.toLowerCase()))
      ));
    });
    return allBlocks;
  }

  // ============ Tabs ============

  async getTabs(): Promise<TerminalTab[]> {
    return [...this.tabs];
  }

  async createTab(name?: string): Promise<TerminalTab> {
    const tab: TerminalTab = {
      id: `tab-${Date.now()}`,
      name: name || `Tab${this.tabs.length + 1}`,
    };
    this.tabs.push(tab);
    return tab;
  }

  async closeTab(tabId: string): Promise<void> {
    this.tabs = this.tabs.filter(t => t.id !== tabId);
  }

  async renameTab(tabId: string, name: string): Promise<void> {
    const tab = this.tabs.find(t => t.id === tabId);
    if (tab) {
      tab.name = name;
    }
  }

  // ============ Settings ============

  async getSettings(): Promise<TerminalSettings> {
    return { ...this.settings };
  }

  async updateSettings(settings: Partial<TerminalSettings>): Promise<void> {
    this.settings = { ...this.settings, ...settings };
  }

  // ============ Git Integration ============

  async getGitStatus(path?: string): Promise<GitStatus | null> {
    // Return mock git status
    return { ...MOCK_GIT_STATUS };
  }

  // ============ File System ============

  async getCurrentDirectory(sessionId: string, paneId: string): Promise<string> {
    return "~/arktermux";
  }

  async changeDirectory(sessionId: string, paneId: string, path: string): Promise<void> {
    // Mock: Just log
    console.log(`[Mock] cd ${path}`);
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

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Create a new Mock Terminal Service instance
 */
export function createMockTerminalService(): ITerminalService {
  return new MockTerminalService();
}
