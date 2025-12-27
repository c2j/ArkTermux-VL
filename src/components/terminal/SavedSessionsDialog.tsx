/**
 * Saved Sessions Dialog
 * Dialog for saving and loading terminal sessions (multiple tabs)
 */

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Save, FolderOpen, Trash2, Clock, Layers } from "lucide-react";
import { TerminalTheme } from "./terminalThemes";
import { cn } from "@/lib/utils";

// Types for saved sessions
export interface SavedTab {
  id: string;
  name: string;
  mode: "single" | "split" | "quad";
  cwd?: string;
}

export interface SavedSession {
  id: string;
  name: string;
  tabs: SavedTab[];
  createdAt: number;
  updatedAt: number;
}

// Local storage key
const STORAGE_KEY = "arktermux-saved-sessions";

// Helper functions for storage
export const loadSavedSessions = (): SavedSession[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveSessions = (sessions: SavedSession[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
};

interface CurrentTab {
  id: string;
  name: string;
}

interface SavedSessionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "save" | "load";
  currentTabs: CurrentTab[];
  currentMode: "single" | "split" | "quad";
  onLoadSession: (session: SavedSession) => void;
  theme?: TerminalTheme;
}

export const SavedSessionsDialog = ({
  open,
  onOpenChange,
  mode,
  currentTabs,
  currentMode,
  onLoadSession,
  theme,
}: SavedSessionsDialogProps) => {
  const [sessionName, setSessionName] = useState("");
  const [selectedTabIds, setSelectedTabIds] = useState<string[]>([]);
  const [savedSessions, setSavedSessions] = useState<SavedSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  // Load saved sessions on open
  useEffect(() => {
    if (open) {
      setSavedSessions(loadSavedSessions());
      // Select all tabs by default for saving
      if (mode === "save") {
        setSelectedTabIds(currentTabs.map((t) => t.id));
        setSessionName("");
      }
      setSelectedSessionId(null);
    }
  }, [open, mode, currentTabs]);

  // Toggle tab selection
  const toggleTab = (tabId: string) => {
    setSelectedTabIds((prev) =>
      prev.includes(tabId) ? prev.filter((id) => id !== tabId) : [...prev, tabId]
    );
  };

  // Save session
  const handleSave = () => {
    if (!sessionName.trim() || selectedTabIds.length === 0) return;

    const selectedTabs = currentTabs
      .filter((t) => selectedTabIds.includes(t.id))
      .map((t) => ({
        id: t.id,
        name: t.name,
        mode: currentMode,
      }));

    const newSession: SavedSession = {
      id: `session-${Date.now()}`,
      name: sessionName.trim(),
      tabs: selectedTabs,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const updated = [...savedSessions, newSession];
    saveSessions(updated);
    setSavedSessions(updated);
    onOpenChange(false);
  };

  // Delete session
  const handleDelete = (sessionId: string) => {
    const updated = savedSessions.filter((s) => s.id !== sessionId);
    saveSessions(updated);
    setSavedSessions(updated);
    if (selectedSessionId === sessionId) {
      setSelectedSessionId(null);
    }
  };

  // Load session
  const handleLoad = () => {
    const session = savedSessions.find((s) => s.id === selectedSessionId);
    if (session) {
      onLoadSession(session);
      onOpenChange(false);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString("zh-CN", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-md"
        style={{
          backgroundColor: theme?.background,
          borderColor: theme?.brightBlack,
          color: theme?.foreground,
        }}
      >
        <DialogHeader>
          <DialogTitle
            className="flex items-center gap-2"
            style={{ color: theme?.foreground }}
          >
            {mode === "save" ? (
              <>
                <Save className="w-4 h-4" style={{ color: theme?.green }} />
                保存会话
              </>
            ) : (
              <>
                <FolderOpen className="w-4 h-4" style={{ color: theme?.blue }} />
                加载会话
              </>
            )}
          </DialogTitle>
          <DialogDescription style={{ color: theme?.brightBlack }}>
            {mode === "save"
              ? "选择要保存的标签页并命名会话"
              : "选择一个已保存的会话来恢复"}
          </DialogDescription>
        </DialogHeader>

        {mode === "save" ? (
          <div className="space-y-4">
            {/* Session name input */}
            <div>
              <label
                className="text-xs font-medium mb-1.5 block"
                style={{ color: theme?.brightBlack }}
              >
                会话名称
              </label>
              <Input
                value={sessionName}
                onChange={(e) => setSessionName(e.target.value)}
                placeholder="输入会话名称..."
                className="h-8 text-sm"
                style={{
                  backgroundColor: `${theme?.brightBlack}20`,
                  borderColor: `${theme?.brightBlack}40`,
                  color: theme?.foreground,
                }}
              />
            </div>

            {/* Tab selection */}
            <div>
              <label
                className="text-xs font-medium mb-1.5 block"
                style={{ color: theme?.brightBlack }}
              >
                选择标签页 ({selectedTabIds.length}/{currentTabs.length})
              </label>
              <div
                className="rounded-md border p-2 space-y-1"
                style={{ borderColor: `${theme?.brightBlack}40` }}
              >
                {currentTabs.map((tab) => (
                  <label
                    key={tab.id}
                    className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer hover:bg-white/5 transition-colors"
                  >
                    <Checkbox
                      checked={selectedTabIds.includes(tab.id)}
                      onCheckedChange={() => toggleTab(tab.id)}
                    />
                    <span className="text-sm font-mono" style={{ color: theme?.foreground }}>
                      {tab.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div>
            {savedSessions.length === 0 ? (
              <div
                className="text-center py-8 text-sm"
                style={{ color: theme?.brightBlack }}
              >
                暂无保存的会话
              </div>
            ) : (
              <ScrollArea className="h-64">
                <div className="space-y-1 pr-4">
                  {savedSessions.map((session) => (
                    <div
                      key={session.id}
                      className={cn(
                        "p-3 rounded-md cursor-pointer transition-all border",
                        selectedSessionId === session.id
                          ? "border-current"
                          : "border-transparent hover:border-current/30"
                      )}
                      style={{
                        backgroundColor:
                          selectedSessionId === session.id
                            ? `${theme?.cyan}20`
                            : `${theme?.brightBlack}10`,
                        borderColor:
                          selectedSessionId === session.id
                            ? theme?.cyan
                            : undefined,
                      }}
                      onClick={() => setSelectedSessionId(session.id)}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="font-medium text-sm"
                          style={{ color: theme?.foreground }}
                        >
                          {session.name}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(session.id);
                          }}
                          className="p-1 rounded hover:bg-red-500/20 transition-colors"
                          style={{ color: theme?.red }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div
                        className="flex items-center gap-3 mt-1.5 text-xs"
                        style={{ color: theme?.brightBlack }}
                      >
                        <span className="flex items-center gap-1">
                          <Layers className="w-3 h-3" />
                          {session.tabs.length} 个标签
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDate(session.updatedAt)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            style={{
              borderColor: `${theme?.brightBlack}40`,
              color: theme?.foreground,
            }}
          >
            取消
          </Button>
          {mode === "save" ? (
            <Button
              size="sm"
              onClick={handleSave}
              disabled={!sessionName.trim() || selectedTabIds.length === 0}
              style={{
                backgroundColor: theme?.green,
                color: theme?.background,
              }}
            >
              <Save className="w-3.5 h-3.5 mr-1.5" />
              保存
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={handleLoad}
              disabled={!selectedSessionId}
              style={{
                backgroundColor: theme?.blue,
                color: theme?.background,
              }}
            >
              <FolderOpen className="w-3.5 h-3.5 mr-1.5" />
              加载
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
