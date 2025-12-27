import { useState } from "react";
import { X, GitBranch, ArrowUp, FileText, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { TerminalTheme } from "./terminalThemes";

interface GitStatus {
  branch: string;
  ahead: number;
  behind: number;
  modified: string[];
  staged: string[];
}

interface DebugSidePanelProps {
  visible: boolean;
  onClose: () => void;
  gitStatus?: GitStatus;
  theme?: TerminalTheme;
  className?: string;
}

export const DebugSidePanel = ({
  visible,
  onClose,
  gitStatus = {
    branch: "main",
    ahead: 1,
    behind: 0,
    modified: ["src/main.rs", "src/ui/mod.rs"],
    staged: [],
  },
  theme,
  className,
}: DebugSidePanelProps) => {
  if (!visible) return null;

  return (
    <div
      className={cn(
        "w-64 border-l flex flex-col animate-slide-in-right",
        className
      )}
      style={{
        backgroundColor: theme?.background || "hsl(var(--card))",
        borderColor: `${theme?.brightBlack || "hsl(var(--border))"}30`,
      }}
    >
      {/* Header */}
      <div
        className="h-8 flex items-center justify-between px-3 border-b"
        style={{ borderColor: `${theme?.brightBlack}30` }}
      >
        <span
          className="text-xs font-medium"
          style={{ color: theme?.foreground }}
        >
          Git Status
        </span>
        <button
          onClick={onClose}
          className="w-5 h-5 rounded flex items-center justify-center hover:bg-secondary transition-all"
          style={{ color: theme?.brightBlack }}
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {/* Branch info */}
      <div className="px-3 py-2 border-b" style={{ borderColor: `${theme?.brightBlack}20` }}>
        <div className="flex items-center gap-2">
          <GitBranch 
            className="w-3.5 h-3.5" 
            style={{ color: theme?.cyan || "hsl(var(--primary))" }}
          />
          <span
            className="text-xs font-mono"
            style={{ color: theme?.foreground }}
          >
            {gitStatus.branch}
          </span>
          {gitStatus.ahead > 0 && (
            <span
              className="flex items-center gap-0.5 text-[10px] px-1 rounded"
              style={{ 
                backgroundColor: `${theme?.green}20`,
                color: theme?.green 
              }}
            >
              <ArrowUp className="w-2.5 h-2.5" />
              {gitStatus.ahead}
            </span>
          )}
        </div>
      </div>

      {/* Modified files */}
      <div className="flex-1 overflow-y-auto">
        {gitStatus.modified.length > 0 && (
          <div className="px-3 py-2">
            <div
              className="text-[10px] uppercase tracking-wider mb-2"
              style={{ color: theme?.brightBlack }}
            >
              Modified
            </div>
            {gitStatus.modified.map((file) => (
              <div
                key={file}
                className="flex items-center gap-2 py-1 text-xs font-mono cursor-pointer hover:opacity-80"
                style={{ color: theme?.yellow || "hsl(var(--warning))" }}
              >
                <FileText className="w-3 h-3" />
                <span className="truncate">{file}</span>
              </div>
            ))}
          </div>
        )}

        {gitStatus.staged.length > 0 && (
          <div className="px-3 py-2">
            <div
              className="text-[10px] uppercase tracking-wider mb-2"
              style={{ color: theme?.brightBlack }}
            >
              Staged
            </div>
            {gitStatus.staged.map((file) => (
              <div
                key={file}
                className="flex items-center gap-2 py-1 text-xs font-mono"
                style={{ color: theme?.green }}
              >
                <FileText className="w-3 h-3" />
                <span className="truncate">{file}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
