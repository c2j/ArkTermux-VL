import { useState, useCallback, useEffect, useRef } from "react";
import { MinimalTabBar } from "./MinimalTabBar";
import { DebugSidePanel } from "./DebugSidePanel";
import { TerminalSidebar } from "./TerminalSidebar";
import { TerminalSearchBar } from "./TerminalSearchBar";
import { TerminalSettings, TerminalSettingsData } from "./TerminalSettings";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { XTermPane, XTermPaneRef } from "./XTermPane";
import { XTermSplitPane, XTermSplitPaneRef } from "./XTermSplitPane";
import { SavedSessionsDialog, SavedSession } from "./SavedSessionsDialog";
import { terminalThemes, TerminalTheme } from "./terminalThemes";
import { cn } from "@/lib/utils";
import { Settings, Command, PanelLeft, Search, Send, Radio, History, ChevronUp, ChevronDown, Save, FolderOpen } from "lucide-react";
import { useTerminal } from "@/contexts/TerminalContext";

// Layout modes - all based on xterm.js
type TerminalMode = "single" | "split" | "quad";

const defaultSettings: TerminalSettingsData = {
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

// Mock sessions data
const mockSessions = [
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

// Pane data for split layouts
const singlePane = [{ id: "main", cwd: "~/arktermux" }];

const splitPanes = [
  { id: "left", cwd: "~/arktermux" },
  { id: "right", cwd: "~/arktermux/src" },
];

const quadPanes = [
  { id: "quad-1", cwd: "~/arktermux" },
  { id: "quad-2", cwd: "~/arktermux/src" },
  { id: "quad-3", cwd: "~/arktermux/tests" },
  { id: "quad-4", cwd: "~" },
];

const mockTabs = [
  { id: "tab1", name: "Tab1" },
  { id: "tab2", name: "Tab2" },
  { id: "tab3", name: "Tab3" },
];

export const TerminalApp = () => {
  // Get real session data from TerminalContext
  const {
    sessions: realSessions,
    activeSessionId: realActiveSessionId,
    activePaneId: realActivePaneId,
    isBackendAvailable,
  } = useTerminal();

  const [mode, setMode] = useState<TerminalMode>("single");
  const [activeTabId, setActiveTabId] = useState("tab1");
  const [tabs, setTabs] = useState(mockTabs);
  const [activePaneId, setActivePaneId] = useState("main");
  const [currentTheme, setCurrentTheme] = useState<TerminalTheme>(terminalThemes[0]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidePanelVisible, setSidePanelVisible] = useState(false);
  const [commandPaletteHint, setCommandPaletteHint] = useState(true);
  const [terminalSettings, setTerminalSettings] = useState<TerminalSettingsData>(defaultSettings);
  const [sessions, setSessions] = useState(mockSessions);
  const [activeSessionId, setActiveSessionId] = useState("session-local-1");
  const [activeSessionPaneId, setActiveSessionPaneId] = useState("pane-1");
  const [broadcastInput, setBroadcastInput] = useState("");
  const [broadcastHistory, setBroadcastHistory] = useState<string[]>([]);
  const [broadcastHistoryIndex, setBroadcastHistoryIndex] = useState(-1);
  const [showBroadcastHistory, setShowBroadcastHistory] = useState(false);
  const [savedSessionsOpen, setSavedSessionsOpen] = useState(false);
  const [savedSessionsMode, setSavedSessionsMode] = useState<"save" | "load">("save");

  // Use real session IDs if backend is available
  const effectiveSessionId = isBackendAvailable && realSessions.length > 0
    ? realActiveSessionId || realSessions[0]?.id
    : activeSessionId;

  const effectivePaneId = isBackendAvailable && realSessions.length > 0
    ? (realActivePaneId || realSessions[0]?.panes[0]?.id)
    : activeSessionPaneId;

  console.log("[TerminalApp] effectiveSessionId:", effectiveSessionId);
  console.log("[TerminalApp] effectivePaneId:", effectivePaneId);
  
  // Refs for broadcast functionality
  const singlePaneRef = useRef<XTermPaneRef>(null);
  const splitPaneRef = useRef<XTermSplitPaneRef>(null);
  const broadcastInputRef = useRef<HTMLInputElement>(null);

  // Get current panes based on mode - use real pane IDs from backend
  const getCurrentPanes = useCallback(() => {
    const session = realSessions.find(s => s.id === effectiveSessionId);
    const panes = session?.panes || [];
    
    console.log('[TerminalApp] getCurrentPanes:', { mode, effectiveSessionId, session, panes });
    
    if (mode === "single") {
      return [{ id: effectivePaneId, cwd: session?.panes[0]?.name || "main" }];
    }
    
    if (mode === "split") {
      if (panes.length >= 2) {
        return panes.slice(0, 2).map((p, i) => ({
          id: p.id,
          cwd: p.name || ("pane-" + (i+1))
        }));
      }
      // Return single pane repeated if only one pane exists (both panes share same ID)
      const firstPaneId = panes[0]?.id || effectivePaneId;
      const firstPaneCwd = panes[0]?.name || "main";
      return [
        { id: firstPaneId, cwd: firstPaneCwd },
        { id: firstPaneId, cwd: firstPaneCwd } // Same ID to share PTY
      ];
    }
    
    if (mode === "quad") {
      if (panes.length >= 4) {
        return panes.map(p => ({
          id: p.id,
          cwd: p.name || "~"
        }));
      }
      // Return fewer panes if not enough exist
      const result = [];
      for (let i = 0; i < 4; i++) {
        if (i < panes.length) {
          result.push({ id: panes[i].id, cwd: panes[i].name || ("pane-" + (i+1)) });
        } else {
          result.push({ id: "quad-" + (i+1), cwd: "~" });
        }
      }
      return result;
    }
    
    return [{ id: effectivePaneId, cwd: "main" }];
  }, [mode, effectiveSessionId, effectivePaneId, realSessions]);

  // Wrapper for pane focus - update the current effective pane ID
  const handlePaneFocus = useCallback((paneId: string) => {
    // Update local state
    setActivePaneId(paneId);
    // The context's realActivePaneId should be updated via terminal context
    console.log('[TerminalApp] Pane focused:', paneId);
  }, [setActivePaneId]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+Shift+P - Mode switch
      if (e.ctrlKey && e.shiftKey && e.key === "P") {
        e.preventDefault();
        setMode((prev) => {
          if (prev === "single") return "split";
          if (prev === "split") return "quad";
          return "single";
        });
        // Update active pane for new mode
        const newMode = prev === "single" ? "split" : prev === "split" ? "quad" : "single";
        
        // Get current session to determine pane ID
        const currentSession = realSessions.find(s => s.id === effectiveSessionId);
        const currentPanes = currentSession?.panes || [];
        
        let newPaneId = "main";
        if (newMode === "split" && currentPanes.length >= 2) {
          newPaneId = currentPanes[0].id; // First pane
        } else if (newMode === "quad" && currentPanes.length >= 4) {
          newPaneId = currentPanes[0].id; // First pane
        } else if (newMode !== "single") {
          // Fallback to current effective pane if available
          newPaneId = currentPanes[0]?.id || effectivePaneId;
        }
        
        console.log('[TerminalApp] Mode switch:', { prev, newMode, newPaneId, currentPanes });
        
        setMode(newMode);
        setActivePaneId(newPaneId);
      }
      // Ctrl+B - Toggle sidebar
      if (e.ctrlKey && e.key === "b") {
        e.preventDefault();
        setSidebarVisible((prev) => !prev);
      }
      // Ctrl+G - Toggle debug side panel
      if (e.ctrlKey && e.key === "g") {
        e.preventDefault();
        setSidePanelVisible((prev) => !prev);
      }
      // Ctrl+F - Search
      if (e.ctrlKey && e.key === "f") {
        e.preventDefault();
        setSearchOpen(true);
      }
      // Escape - Close overlays
      if (e.key === "Escape") {
        setSearchOpen(false);
        setSettingsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mode]);

  // Hide command palette hint after 3 seconds
  useEffect(() => {
    const timer = setTimeout(() => setCommandPaletteHint(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  const handleNewTab = () => {
    const newTab = { id: `tab-${Date.now()}`, name: `Tab${tabs.length + 1}` };
    setTabs([...tabs, newTab]);
    setActiveTabId(newTab.id);
  };

  const handleCloseTab = (tabId: string) => {
    if (tabs.length > 1) {
      const newTabs = tabs.filter((t) => t.id !== tabId);
      setTabs(newTabs);
      if (activeTabId === tabId) {
        setActiveTabId(newTabs[0].id);
      }
    }
  };

  const handleConnectHost = (config: {
    host: string;
    port: string;
    username: string;
    authType: "password" | "key";
  }) => {
    const newSession = {
      id: `session-ssh-${Date.now()}`,
      name: config.host,
      panes: [{ id: `pane-${Date.now()}`, name: "shell", active: true }],
      isRemote: true,
      remoteHost: `${config.username}@${config.host}:${config.port}`,
    };
    setSessions((prev) => [...prev, newSession]);
    setActiveSessionId(newSession.id);
    setActiveSessionPaneId(newSession.panes[0].id);
  };

  const handleNewSession = () => {
    const newSession = {
      id: `session-${Date.now()}`,
      name: `Session ${sessions.length + 1}`,
      panes: [{ id: `pane-${Date.now()}`, name: "main", active: true }],
      isRemote: false,
    };
    setSessions((prev) => [...prev, newSession]);
    setActiveSessionId(newSession.id);
    setActiveSessionPaneId(newSession.panes[0].id);
  };

  const modeLabels: Record<TerminalMode, string> = {
    single: "单窗口",
    split: "双分屏",
    quad: "四分屏",
  };

  // Broadcast command to all panes
  const handleBroadcast = useCallback(() => {
    const command = broadcastInput.trim();
    if (!command) return;
    
    if (mode === "single") {
      singlePaneRef.current?.executeCommand(command);
    } else {
      splitPaneRef.current?.broadcastCommand(command);
    }
    
    // Add to history (avoid duplicates at the end)
    setBroadcastHistory((prev) => {
      const filtered = prev.filter((c) => c !== command);
      return [...filtered, command].slice(-20); // Keep last 20
    });
    setBroadcastHistoryIndex(-1);
    setBroadcastInput("");
    setShowBroadcastHistory(false);
  }, [broadcastInput, mode]);

  // Handle broadcast input keyboard navigation
  const handleBroadcastKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleBroadcast();
      return;
    }
    
    // Up arrow - navigate history
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (broadcastHistory.length > 0) {
        const newIndex = Math.min(broadcastHistoryIndex + 1, broadcastHistory.length - 1);
        setBroadcastHistoryIndex(newIndex);
        setBroadcastInput(broadcastHistory[broadcastHistory.length - 1 - newIndex]);
      }
      return;
    }
    
    // Down arrow - navigate history
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (broadcastHistoryIndex > 0) {
        const newIndex = broadcastHistoryIndex - 1;
        setBroadcastHistoryIndex(newIndex);
        setBroadcastInput(broadcastHistory[broadcastHistory.length - 1 - newIndex]);
      } else if (broadcastHistoryIndex === 0) {
        setBroadcastHistoryIndex(-1);
        setBroadcastInput("");
      }
      return;
    }
    
    // Escape - close history dropdown
    if (e.key === "Escape") {
      setShowBroadcastHistory(false);
      return;
    }
  }, [broadcastHistory, broadcastHistoryIndex, handleBroadcast]);

  // Select from history dropdown
  const selectFromHistory = useCallback((command: string) => {
    setBroadcastInput(command);
    setShowBroadcastHistory(false);
    broadcastInputRef.current?.focus();
  }, []);

  // Open save session dialog
  const openSaveSession = useCallback(() => {
    setSavedSessionsMode("save");
    setSavedSessionsOpen(true);
  }, []);

  // Open load session dialog
  const openLoadSession = useCallback(() => {
    setSavedSessionsMode("load");
    setSavedSessionsOpen(true);
  }, []);

  // Handle loading a saved session
  const handleLoadSession = useCallback((session: SavedSession) => {
    // Restore tabs from saved session
    const restoredTabs = session.tabs.map((tab, index) => ({
      id: `restored-${Date.now()}-${index}`,
      name: tab.name,
    }));
    
    if (restoredTabs.length > 0) {
      setTabs(restoredTabs);
      setActiveTabId(restoredTabs[0].id);
      // Restore mode from the first tab (all tabs in a session share the same mode)
      if (session.tabs[0]?.mode) {
        setMode(session.tabs[0].mode);
      }
    }
  }, []);

  return (
    <div
      className="h-screen w-full flex flex-col overflow-hidden"
      style={{
        backgroundColor: currentTheme.background,
        color: currentTheme.foreground,
      }}
    >
      {/* Command palette hint - only shows briefly */}
      {commandPaletteHint && (
        <div
          className="absolute top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono animate-fade-in"
          style={{
            backgroundColor: `${currentTheme.brightBlack}30`,
            color: currentTheme.brightBlack,
          }}
        >
          <Command className="w-3 h-3" />
          <span>Ctrl+Shift+P 切换布局 · Ctrl+B 侧边栏 · Ctrl+G Git面板</span>
        </div>
      )}

      {/* Minimal tab bar - only in split modes */}
      {mode !== "single" && (
        <MinimalTabBar
          tabs={tabs}
          activeTabId={activeTabId}
          onTabSelect={setActiveTabId}
          onTabClose={handleCloseTab}
          onNewTab={handleNewTab}
          onSearch={() => setSearchOpen(true)}
          theme={currentTheme}
        />
      )}

      {/* Search bar */}
      <TerminalSearchBar
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        history={[]}
        onSelectCommand={() => {}}
      />

      {/* Settings dialog */}
      <TerminalSettings
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={terminalSettings}
        onSettingsChange={setTerminalSettings}
      />

      {/* Main content area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sessions Sidebar - can be toggled with Ctrl+B */}
        {sidebarVisible && (
          <TerminalSidebar
            sessions={sessions}
            activeSessionId={effectiveSessionId}
            activePaneId={effectivePaneId}
            onSessionSelect={(sessionId) => {
              // This should update the context
              console.log('[TerminalApp] Session selected:', sessionId);
            }}
            onPaneSelect={(sessionId, paneId) => {
              // This should update the context
              console.log('[TerminalApp] Pane selected:', sessionId, paneId);
            }}
            onNewSession={handleNewSession}
            onConnectHost={handleConnectHost}
            collapsed={sidebarCollapsed}
            theme={currentTheme}
          />
        )}

        {/* Terminal content based on mode - all using xterm.js */}
        <div className="flex-1 overflow-hidden">
          {mode === "single" && (
            <XTermPane
              ref={singlePaneRef}
              id="main-xterm"
              sessionId={effectiveSessionId}
              paneId={effectivePaneId}
              theme={currentTheme}
              isActive={true}
              fontSize={terminalSettings.fontSize}
              fontFamily={terminalSettings.fontFamily}
              cursorStyle={terminalSettings.cursorStyle}
              cursorBlink={terminalSettings.cursorBlink}
            />
          )}

          {mode === "split" && (
            <XTermSplitPane
              ref={splitPaneRef}
              layout="horizontal"
              panes={getCurrentPanes()}
              activePaneId={effectivePaneId}
              onPaneFocus={handlePaneFocus}
              theme={currentTheme}
              fontSize={terminalSettings.fontSize}
              fontFamily={terminalSettings.fontFamily}
              cursorStyle={terminalSettings.cursorStyle}
              cursorBlink={terminalSettings.cursorBlink}
            />
          )}

          {mode === "quad" && (
            <XTermSplitPane
              ref={splitPaneRef}
              layout="quad"
              panes={getCurrentPanes()}
              activePaneId={effectivePaneId}
              onPaneFocus={handlePaneFocus}
              theme={currentTheme}
              fontSize={terminalSettings.fontSize}
              fontFamily={terminalSettings.fontFamily}
              cursorStyle={terminalSettings.cursorStyle}
              cursorBlink={terminalSettings.cursorBlink}
            />
          )}
        </div>

        {/* Git side panel - can be toggled with Ctrl+G */}
        <DebugSidePanel
          visible={sidePanelVisible}
          onClose={() => setSidePanelVisible(false)}
          theme={currentTheme}
        />
      </div>

      {/* Fixed bottom status bar */}
      <div
        className="border-t px-4 py-2 flex items-center gap-3"
        style={{
          backgroundColor: currentTheme.background,
          borderColor: `${currentTheme.brightBlack}30`,
        }}
      >
        {/* Sidebar toggle + Session save/load buttons */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setSidebarVisible(!sidebarVisible)}
            className={cn(
              "w-6 h-6 rounded flex items-center justify-center transition-opacity",
              sidebarVisible ? "opacity-100" : "opacity-50 hover:opacity-100"
            )}
            style={{ color: sidebarVisible ? currentTheme.cyan : currentTheme.brightBlack }}
            title="Ctrl+B 切换侧边栏"
          >
            <PanelLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={openSaveSession}
            className="w-6 h-6 rounded flex items-center justify-center opacity-50 hover:opacity-100 transition-opacity"
            style={{ color: currentTheme.green }}
            title="保存会话"
          >
            <Save className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={openLoadSession}
            className="w-6 h-6 rounded flex items-center justify-center opacity-50 hover:opacity-100 transition-opacity"
            style={{ color: currentTheme.blue }}
            title="加载会话"
          >
            <FolderOpen className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Search button */}
        <button
          onClick={() => setSearchOpen(true)}
          className="w-6 h-6 rounded flex items-center justify-center opacity-50 hover:opacity-100 transition-opacity"
          style={{ color: currentTheme.brightBlack }}
          title="Ctrl+F 搜索"
        >
          <Search className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px" style={{ backgroundColor: `${currentTheme.brightBlack}30` }} />

        {/* Mode indicator */}
        <button
          onClick={() => setMode(mode === "single" ? "split" : mode === "split" ? "quad" : "single")}
          className="text-[10px] px-2 py-0.5 rounded font-mono opacity-50 hover:opacity-100 transition-opacity"
          style={{
            backgroundColor: `${currentTheme.brightBlack}20`,
            color: currentTheme.brightBlack,
          }}
          title="Ctrl+Shift+P 切换布局"
        >
          {modeLabels[mode]}
        </button>

        {/* Theme switcher */}
        <ThemeSwitcher
          currentTheme={currentTheme}
          onThemeChange={setCurrentTheme}
        />

        {/* Settings button */}
        <button
          onClick={() => setSettingsOpen(true)}
          className="w-6 h-6 rounded flex items-center justify-center opacity-50 hover:opacity-100 transition-opacity"
          style={{ color: currentTheme.brightBlack }}
        >
          <Settings className="w-3.5 h-3.5" />
        </button>

        {/* Broadcast input - only visible in multi-pane mode */}
        {mode !== "single" && (
          <div className="flex-1 flex items-center gap-2">
            <div 
              className="flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-mono"
              style={{
                backgroundColor: `${currentTheme.yellow}20`,
                color: currentTheme.yellow,
              }}
            >
              <Radio className="w-3 h-3" />
              <span>广播</span>
            </div>
            
            {/* History button */}
            {broadcastHistory.length > 0 && (
              <div className="relative">
                <button
                  onClick={() => setShowBroadcastHistory(!showBroadcastHistory)}
                  className={cn(
                    "w-6 h-6 rounded flex items-center justify-center transition-all",
                    showBroadcastHistory ? "opacity-100" : "opacity-50 hover:opacity-100"
                  )}
                  style={{ 
                    backgroundColor: showBroadcastHistory ? `${currentTheme.cyan}20` : undefined,
                    color: showBroadcastHistory ? currentTheme.cyan : currentTheme.brightBlack,
                  }}
                  title="历史命令 (↑↓)"
                >
                  <History className="w-3.5 h-3.5" />
                </button>
                
                {/* History dropdown */}
                {showBroadcastHistory && (
                  <div 
                    className="absolute bottom-full left-0 mb-2 min-w-[200px] max-w-[400px] rounded-lg shadow-lg border overflow-hidden z-50"
                    style={{
                      backgroundColor: currentTheme.background,
                      borderColor: `${currentTheme.brightBlack}30`,
                    }}
                  >
                    <div 
                      className="px-2 py-1.5 text-[10px] font-mono border-b flex items-center justify-between"
                      style={{ 
                        color: currentTheme.brightBlack,
                        borderColor: `${currentTheme.brightBlack}20`,
                      }}
                    >
                      <span>历史命令</span>
                      <span className="opacity-50">↑↓ 导航</span>
                    </div>
                    <div className="max-h-[200px] overflow-y-auto">
                      {[...broadcastHistory].reverse().map((cmd, index) => (
                        <button
                          key={index}
                          onClick={() => selectFromHistory(cmd)}
                          className={cn(
                            "w-full px-3 py-1.5 text-left text-xs font-mono truncate transition-colors",
                            broadcastHistoryIndex === index && "ring-1 ring-inset"
                          )}
                          style={{
                            color: currentTheme.foreground,
                            backgroundColor: broadcastHistoryIndex === index 
                              ? `${currentTheme.cyan}15` 
                              : undefined,
                            boxShadow: broadcastHistoryIndex === index 
                              ? `inset 0 0 0 1px ${currentTheme.cyan}40` 
                              : undefined,
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = `${currentTheme.brightBlack}20`;
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = broadcastHistoryIndex === index 
                              ? `${currentTheme.cyan}15` 
                              : 'transparent';
                          }}
                        >
                          {cmd}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            
            <div className="flex-1 relative group">
              <input
                ref={broadcastInputRef}
                type="text"
                value={broadcastInput}
                onChange={(e) => {
                  setBroadcastInput(e.target.value);
                  setBroadcastHistoryIndex(-1);
                }}
                onKeyDown={handleBroadcastKeyDown}
                onFocus={(e) => {
                  setShowBroadcastHistory(false);
                  e.currentTarget.style.borderColor = currentTheme.cyan;
                  e.currentTarget.style.backgroundColor = `${currentTheme.brightBlack}20`;
                  e.currentTarget.style.boxShadow = `0 0 0 2px ${currentTheme.cyan}30`;
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = `${currentTheme.brightBlack}30`;
                  e.currentTarget.style.backgroundColor = `${currentTheme.brightBlack}10`;
                  e.currentTarget.style.boxShadow = 'none';
                }}
                placeholder={broadcastHistory.length > 0 ? "输入命令... (↑ 历史)" : "输入命令同步到所有窗口..."}
                className="w-full h-7 px-3 text-xs font-mono font-medium rounded border transition-all duration-200 outline-none placeholder:opacity-40"
                style={{
                  backgroundColor: `${currentTheme.brightBlack}10`,
                  color: currentTheme.brightBlack,
                  borderColor: `${currentTheme.brightBlack}30`,
                  caretColor: currentTheme.cyan,
                }}
              />
              {broadcastHistoryIndex >= 0 && (
                <div 
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5 text-[9px] font-mono"
                  style={{ color: currentTheme.brightBlack }}
                >
                  <ChevronUp className="w-3 h-3" />
                  {broadcastHistoryIndex + 1}/{broadcastHistory.length}
                  <ChevronDown className="w-3 h-3" />
                </div>
              )}
            </div>
            <button
              onClick={handleBroadcast}
              disabled={!broadcastInput.trim()}
              className={cn(
                "w-6 h-6 rounded flex items-center justify-center transition-all",
                broadcastInput.trim() 
                  ? "opacity-100 hover:scale-105" 
                  : "opacity-30 cursor-not-allowed"
              )}
              style={{ 
                backgroundColor: broadcastInput.trim() ? `${currentTheme.green}20` : undefined,
                color: broadcastInput.trim() ? currentTheme.green : currentTheme.brightBlack,
              }}
              title="发送到所有窗口"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Spacer - only in single mode */}
        {mode === "single" && <div className="flex-1" />}

        {/* Active session indicator */}
        <span
          className="text-[10px] font-mono"
          style={{ color: currentTheme.brightBlack }}
        >
          {sessions.find(s => s.id === activeSessionId)?.name || "Local"}
        </span>

        {/* Git panel toggle */}
        <button
          onClick={() => setSidePanelVisible(!sidePanelVisible)}
          className={cn(
            "text-[10px] px-2 py-0.5 rounded font-mono transition-opacity",
            sidePanelVisible ? "opacity-100" : "opacity-50 hover:opacity-100"
          )}
          style={{
            backgroundColor: sidePanelVisible ? `${currentTheme.cyan}20` : `${currentTheme.brightBlack}20`,
            color: sidePanelVisible ? currentTheme.cyan : currentTheme.brightBlack,
          }}
          title="Ctrl+G Git面板"
        >
          Git
        </button>
      </div>

      {/* Saved Sessions Dialog */}
      <SavedSessionsDialog
        open={savedSessionsOpen}
        onOpenChange={setSavedSessionsOpen}
        mode={savedSessionsMode}
        currentTabs={tabs}
        currentMode={mode}
        onLoadSession={handleLoadSession}
        theme={currentTheme}
      />
    </div>
  );
};
