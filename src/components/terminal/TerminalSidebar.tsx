import { useState } from "react";
import { ChevronRight, ChevronDown, Plus, Terminal, Layers, Globe, Server } from "lucide-react";
import { cn } from "@/lib/utils";
import { ConnectHostDialog } from "./ConnectHostDialog";
import { TerminalTheme } from "./terminalThemes";

interface Session {
  id: string;
  name: string;
  panes: { id: string; name: string; active?: boolean }[];
  isRemote?: boolean;
  remoteHost?: string;
}

interface TerminalSidebarProps {
  sessions: Session[];
  activeSessionId: string;
  activePaneId: string;
  onSessionSelect: (sessionId: string) => void;
  onPaneSelect: (sessionId: string, paneId: string) => void;
  onNewSession: () => void;
  onConnectHost?: (config: {
    host: string;
    port: string;
    username: string;
    authType: "password" | "key";
  }) => void;
  collapsed?: boolean;
  theme?: TerminalTheme;
}

export const TerminalSidebar = ({
  sessions,
  activeSessionId,
  activePaneId,
  onSessionSelect,
  onPaneSelect,
  onNewSession,
  onConnectHost,
  collapsed = false,
  theme,
}: TerminalSidebarProps) => {
  const [expandedSessions, setExpandedSessions] = useState<string[]>([activeSessionId]);

  const toggleSession = (sessionId: string) => {
    setExpandedSessions((prev) =>
      prev.includes(sessionId)
        ? prev.filter((id) => id !== sessionId)
        : [...prev, sessionId]
    );
  };

  const handleConnect = (config: {
    host: string;
    port: string;
    username: string;
    authType: "password" | "key";
  }) => {
    onConnectHost?.(config);
  };

  if (collapsed) {
    return (
      <div 
        className="w-12 h-full border-r flex flex-col items-center py-3 gap-2"
        style={{
          backgroundColor: theme?.black || "hsl(var(--card))",
          borderColor: `${theme?.brightBlack || "hsl(var(--border))"}30`,
        }}
      >
        {sessions.map((session) => (
          <button
            key={session.id}
            onClick={() => onSessionSelect(session.id)}
            className="w-8 h-8 rounded-md flex items-center justify-center transition-all"
            style={{
              backgroundColor: session.id === activeSessionId 
                ? `${theme?.cyan || "hsl(var(--primary))"}20` 
                : undefined,
              color: session.id === activeSessionId 
                ? theme?.cyan || "hsl(var(--primary))"
                : theme?.brightBlack || "hsl(var(--muted-foreground))",
            }}
          >
            {session.isRemote ? (
              <Server className="w-4 h-4" />
            ) : (
              <Terminal className="w-4 h-4" />
            )}
          </button>
        ))}
        <div className="mt-auto flex flex-col gap-2">
          <ConnectHostDialog
            onConnect={handleConnect}
            trigger={
              <button 
                className="w-8 h-8 rounded-md flex items-center justify-center transition-all hover:opacity-80"
                style={{ color: theme?.cyan || "hsl(var(--primary))" }}
              >
                <Globe className="w-4 h-4" />
              </button>
            }
          />
          <button
            onClick={onNewSession}
            className="w-8 h-8 rounded-md flex items-center justify-center transition-all hover:opacity-80"
            style={{ color: theme?.brightBlack || "hsl(var(--muted-foreground))" }}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="w-56 h-full border-r flex flex-col"
      style={{
        backgroundColor: theme?.black || "hsl(var(--card))",
        borderColor: `${theme?.brightBlack || "hsl(var(--border))"}30`,
      }}
    >
      <div 
        className="px-3 py-3 border-b"
        style={{ borderColor: `${theme?.brightBlack}30` }}
      >
        <div className="flex items-center justify-between">
          <span 
            className="text-xs font-medium uppercase tracking-wider"
            style={{ color: theme?.brightBlack }}
          >
            Sessions
          </span>
          <div className="flex items-center gap-1">
            <ConnectHostDialog
              onConnect={handleConnect}
              trigger={
                <button 
                  className="w-5 h-5 rounded flex items-center justify-center transition-all hover:opacity-80"
                  style={{ color: theme?.cyan }}
                >
                  <Globe className="w-3.5 h-3.5" />
                </button>
              }
            />
            <button
              onClick={onNewSession}
              className="w-5 h-5 rounded flex items-center justify-center transition-all hover:opacity-80"
              style={{ color: theme?.brightBlack }}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        {sessions.map((session) => (
          <div key={session.id}>
            <button
              onClick={() => toggleSession(session.id)}
              className="w-full px-3 py-1.5 flex items-center gap-2 text-sm transition-all"
              style={{
                color: session.id === activeSessionId 
                  ? theme?.cyan 
                  : theme?.brightBlack,
              }}
            >
              {expandedSessions.includes(session.id) ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              {session.isRemote ? (
                <Server className="w-3.5 h-3.5" style={{ color: theme?.cyan }} />
              ) : (
                <Terminal className="w-3.5 h-3.5" />
              )}
              <span className="font-mono text-xs truncate">{session.name}</span>
              {session.isRemote && (
                <span 
                  className="ml-auto text-[10px] px-1 py-0.5 rounded"
                  style={{ 
                    backgroundColor: `${theme?.cyan}20`,
                    color: theme?.cyan,
                  }}
                >
                  SSH
                </span>
              )}
            </button>

            {expandedSessions.includes(session.id) && (
              <div 
                className="ml-6 border-l"
                style={{ borderColor: `${theme?.brightBlack}30` }}
              >
                {session.remoteHost && (
                  <div 
                    className="px-3 py-1 text-[10px] font-mono truncate"
                    style={{ color: theme?.brightBlack }}
                  >
                    {session.remoteHost}
                  </div>
                )}
                {session.panes.map((pane) => (
                  <button
                    key={pane.id}
                    onClick={() => onPaneSelect(session.id, pane.id)}
                    className="w-full px-3 py-1 flex items-center gap-2 text-xs font-mono transition-all"
                    style={{
                      color: pane.id === activePaneId && session.id === activeSessionId
                        ? theme?.cyan
                        : theme?.brightBlack,
                      backgroundColor: pane.id === activePaneId && session.id === activeSessionId
                        ? `${theme?.cyan}10`
                        : undefined,
                    }}
                  >
                    <Layers className="w-3 h-3" />
                    <span>{pane.name}</span>
                    {pane.active && (
                      <span 
                        className="ml-auto w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: theme?.green }}
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Quick Connect Section */}
      <div 
        className="border-t p-3"
        style={{ borderColor: `${theme?.brightBlack}30` }}
      >
        <ConnectHostDialog
          onConnect={handleConnect}
          trigger={
            <button 
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-medium transition-all"
              style={{
                backgroundColor: `${theme?.cyan}15`,
                color: theme?.cyan,
              }}
            >
              <Globe className="w-4 h-4" />
              Connect to Host
            </button>
          }
        />
      </div>
    </div>
  );
};
