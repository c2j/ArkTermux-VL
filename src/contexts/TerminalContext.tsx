/**
 * Terminal Context Provider
 * Provides the terminal service instance to all components
 */

import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import {
  ITerminalService,
  createTerminalService,
  TerminalSession,
  CommandBlock,
  TerminalTab,
  TerminalSettings,
  GitStatus,
  SSHConnectionConfig,
  TerminalMode,
  DEFAULT_TERMINAL_SETTINGS,
} from "@/lib/terminal";

// ============ Context Types ============

interface TerminalState {
  // Service status
  isReady: boolean;
  isBackendAvailable: boolean;
  
  // XTerm instances (map paneId to XTermRef)
  xtermRefs: Map<string, XTermRef>;

  // Sessions
  sessions: TerminalSession[];
  activeSessionId: string | null;
  activePaneId: string | null;
  
  // Command blocks (for current session)
  commandBlocks: CommandBlock[];
  
  // Tabs
  tabs: TerminalTab[];
  activeTabId: string | null;
  
  // Settings
  settings: TerminalSettings;
  
  // Git
  gitStatus: GitStatus | null;
  
  // Mode
  mode: TerminalMode;
}

interface TerminalActions {
    // Session actions
    createSession: (name?: string) => Promise<TerminalSession>;
    connectSSH: (config: SSHConnectionConfig) => Promise<TerminalSession>;
    closeSession: (sessionId: string) => Promise<void>;
    selectSession: (sessionId: string, paneId?: string) => void;
  
    // XTerm instance management
    registerXTermRef: (paneId: string, ref: XTermRef) => void;
    unregisterXTermRef: (paneId: string) => void;
  
    // Command actions  executeCommand: (command: string) => Promise<CommandBlock>;
  clearHistory: () => Promise<void>;
  searchHistory: (query: string) => Promise<CommandBlock[]>;
  
  // Tab actions
  createTab: (name?: string) => Promise<TerminalTab>;
  closeTab: (tabId: string) => Promise<void>;
  selectTab: (tabId: string) => void;
  
  // Settings actions
  updateSettings: (settings: Partial<TerminalSettings>) => Promise<void>;
  
  // Mode actions
  setMode: (mode: TerminalMode) => void;
  
  // Refresh data
  refreshSessions: () => Promise<void>;
  refreshGitStatus: () => Promise<void>;
}

interface TerminalContextValue extends TerminalState, TerminalActions {}

// ============ Context ============

const TerminalContext = createContext<TerminalContextValue | null>(null);

// ============ Provider Props ============

interface TerminalProviderProps {
  children: ReactNode;
  /** Force mock service even in Tauri environment */
  forceMock?: boolean;
}

// ============ Provider Component ============

export function TerminalProvider({ children, forceMock = false }: TerminalProviderProps) {
  // Service instance
  const [service] = useState<ITerminalService>(() => createTerminalService());
  
  // State
  const [isReady, setIsReady] = useState(false);
  const [isBackendAvailable, setIsBackendAvailable] = useState(false);
  const [sessions, setSessions] = useState<TerminalSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activePaneId, setActivePaneId] = useState<string | null>(null);
  const [commandBlocks, setCommandBlocks] = useState<CommandBlock[]>([]);
  const [tabs, setTabs] = useState<TerminalTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [settings, setSettings] = useState<TerminalSettings>(DEFAULT_TERMINAL_SETTINGS);
  const [gitStatus, setGitStatus] = useState<GitStatus | null>(null);
  const [mode, setMode] = useState<TerminalMode>("pure");

  // Initialize service
  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        // Debug: Log which service is being used
        console.log("[TerminalProvider] Service constructor:", service.constructor.name);
        console.log("[TerminalProvider] Window has __TAURI__:", typeof window !== "undefined" && "__TAURI__" in window);

        await service.initialize();

        if (!mounted) return;

        const backendAvailable = service.isBackendAvailable();
        console.log("[TerminalProvider] Backend available:", backendAvailable);
        console.log("[TerminalProvider] Service type:", service.constructor.name);
        setIsBackendAvailable(backendAvailable);
        
        // Load initial data
        const loadedSessions = await service.getSessions();

        // Settings feature not yet implemented in backend
        let loadedSettings: TerminalSettings = DEFAULT_TERMINAL_SETTINGS;
        try {
          loadedSettings = await service.getSettings();
        } catch (error) {
          console.warn("[TerminalProvider] Settings not available in backend yet, using defaults");
        }

        // Tabs feature not yet implemented in backend
        let loadedTabs: TerminalTab[] = [];
        try {
          loadedTabs = await service.getTabs();
        } catch (error) {
          console.warn("[TerminalProvider] Tabs not available in backend yet, using empty array");
        }

        if (!mounted) return;

        console.log("[TerminalProvider] Loaded sessions:", loadedSessions);
        console.log("[TerminalProvider] Sessions count:", loadedSessions.length);

        setSessions(loadedSessions);
        setTabs(loadedTabs);
        setSettings(loadedSettings);
        
        // Set initial active session
        if (loadedSessions.length > 0) {
          setActiveSessionId(loadedSessions[0].id);
          if (loadedSessions[0].panes.length > 0) {
            setActivePaneId(loadedSessions[0].panes[0].id);
          }

          // Load history for first session (not yet implemented)
          try {
            const history = await service.getCommandHistory(loadedSessions[0].id);
            if (mounted) {
              setCommandBlocks(history);
            }
          } catch (error) {
            console.warn("[TerminalProvider] Command history not available in backend yet");
            setCommandBlocks([]);
          }
        }

        // Set initial active tab
        if (loadedTabs.length > 0) {
          setActiveTabId(loadedTabs[0].id);
        }

        // Load git status (not yet implemented)
        try {
          const status = await service.getGitStatus();
          if (mounted) {
            setGitStatus(status);
          }
        } catch (error) {
          console.warn("[TerminalProvider] Git status not available in backend yet");
          setGitStatus(null);
        }
        
        setIsReady(true);
      } catch (error) {
        console.error("[TerminalProvider] Initialization failed:", error);
      }
    }

    init();

    return () => {
      mounted = false;
      service.dispose();
    };
  }, [service]);

  // Load command history when session changes
  useEffect(() => {
    if (!isReady || !activeSessionId) return;

    service.getCommandHistory(activeSessionId)
      .then(setCommandBlocks)
      .catch(() => {
        // Command history not implemented in backend yet
        setCommandBlocks([]);
      });
  }, [isReady, activeSessionId, service]);

  // ============ Session Actions ============

  const createSession = useCallback(async (name?: string) => {
    const session = await service.createSession(name);
    setSessions(prev => [...prev, session]);
    setActiveSessionId(session.id);
    if (session.panes.length > 0) {
      setActivePaneId(session.panes[0].id);
    }
    setCommandBlocks([]);
    return session;
  }, [service]);

  const connectSSH = useCallback(async (config: SSHConnectionConfig) => {
    const session = await service.connectSSH(config);
    setSessions(prev => [...prev, session]);
    setActiveSessionId(session.id);
    if (session.panes.length > 0) {
      setActivePaneId(session.panes[0].id);
    }
    const history = await service.getCommandHistory(session.id);
    setCommandBlocks(history);
    return session;
  }, [service]);

  const closeSession = useCallback(async (sessionId: string) => {
    await service.closeSession(sessionId);
    setSessions(prev => prev.filter(s => s.id !== sessionId));
    
    // If closing active session, switch to first available
    if (activeSessionId === sessionId) {
      const remaining = sessions.filter(s => s.id !== sessionId);
      if (remaining.length > 0) {
        setActiveSessionId(remaining[0].id);
        setActivePaneId(remaining[0].panes[0]?.id || null);
      } else {
        setActiveSessionId(null);
        setActivePaneId(null);
        setCommandBlocks([]);
      }
    }
  }, [service, activeSessionId, sessions]);

  const selectSession = useCallback((sessionId: string, paneId?: string) => {
    setActiveSessionId(sessionId);
    const session = sessions.find(s => s.id === sessionId);
    if (paneId) {
      setActivePaneId(paneId);
    } else if (session?.panes.length) {
      setActivePaneId(session.panes[0].id);
    }
  }, [sessions]);

  // ============ Command Actions ============

  const executeCommand = useCallback(async (command: string) => {
    if (!activeSessionId || !activePaneId) {
      throw new Error("No active session");
    }
    
    const block = await service.executeCommand(activeSessionId, activePaneId, command);
    setCommandBlocks(prev => [...prev, block]);
    return block;
  }, [service, activeSessionId, activePaneId]);

  const clearHistory = useCallback(async () => {
    if (!activeSessionId) return;
    await service.clearHistory(activeSessionId);
    setCommandBlocks([]);
  }, [service, activeSessionId]);

  const searchHistory = useCallback(async (query: string) => {
    return service.searchHistory(query);
  }, [service]);

  // ============ Tab Actions ============

  const createTab = useCallback(async (name?: string) => {
    const tab = await service.createTab(name);
    setTabs(prev => [...prev, tab]);
    setActiveTabId(tab.id);
    return tab;
  }, [service]);

  const closeTab = useCallback(async (tabId: string) => {
    if (tabs.length <= 1) return; // Keep at least one tab
    
    await service.closeTab(tabId);
    setTabs(prev => prev.filter(t => t.id !== tabId));
    
    if (activeTabId === tabId) {
      const remaining = tabs.filter(t => t.id !== tabId);
      if (remaining.length > 0) {
        setActiveTabId(remaining[0].id);
      }
    }
  }, [service, tabs, activeTabId]);

  const selectTab = useCallback((tabId: string) => {
    setActiveTabId(tabId);
  }, []);

  // ============ Settings Actions ============

  const updateSettings = useCallback(async (newSettings: Partial<TerminalSettings>) => {
    await service.updateSettings(newSettings);
    setSettings(prev => ({ ...prev, ...newSettings }));
  }, [service]);

  // ============ Refresh Actions ============

  const refreshSessions = useCallback(async () => {
    const loadedSessions = await service.getSessions();
    setSessions(loadedSessions);
  }, [service]);

  const refreshGitStatus = useCallback(async () => {
    const status = await service.getGitStatus();
    setGitStatus(status);
  }, [service]);

  // ============ Context Value ============

  const value: TerminalContextValue = {
    // State
    isReady,
    isBackendAvailable,
    sessions,
    activeSessionId,
    activePaneId,
    commandBlocks,
    tabs,
    activeTabId,
    settings,
    gitStatus,
    mode,
    
    // Actions
    createSession,
    connectSSH,
    closeSession,
    selectSession,
    executeCommand,
    clearHistory,
    searchHistory,
    createTab,
    closeTab,
    selectTab,
    updateSettings,
    setMode,
    refreshSessions,
    refreshGitStatus,
  };

  return (
    <TerminalContext.Provider value={value}>
      {children}
    </TerminalContext.Provider>
  );
}

// ============ Hook ============

export function useTerminal(): TerminalContextValue {
  const context = useContext(TerminalContext);
  if (!context) {
    throw new Error("useTerminal must be used within a TerminalProvider");
  }
  return context;
}

// ============ Selector Hooks ============

export function useTerminalSessions() {
  const { sessions, activeSessionId, activePaneId, selectSession, createSession, connectSSH, closeSession } = useTerminal();
  return { sessions, activeSessionId, activePaneId, selectSession, createSession, connectSSH, closeSession };
}

export function useTerminalCommands() {
  const { commandBlocks, executeCommand, clearHistory, searchHistory } = useTerminal();
  return { commandBlocks, executeCommand, clearHistory, searchHistory };
}

export function useTerminalTabs() {
  const { tabs, activeTabId, selectTab, createTab, closeTab } = useTerminal();
  return { tabs, activeTabId, selectTab, createTab, closeTab };
}

export function useTerminalSettings() {
  const { settings, updateSettings } = useTerminal();
  return { settings, updateSettings };
}

export function useTerminalMode() {
  const { mode, setMode } = useTerminal();
  return { mode, setMode };
}
