import { useState } from "react";
import { PanelLeft, Maximize2, LayoutGrid, Blocks, Command } from "lucide-react";
import { cn } from "@/lib/utils";

type TerminalMode = "immersive" | "blocks" | "split";

interface ModeToggleProps {
  mode: TerminalMode;
  onModeChange: (mode: TerminalMode) => void;
  sidebarVisible: boolean;
  onToggleSidebar: () => void;
}

export const ModeToggle = ({
  mode,
  onModeChange,
  sidebarVisible,
  onToggleSidebar,
}: ModeToggleProps) => {
  const modes = [
    { id: "immersive" as TerminalMode, icon: Maximize2, label: "沉浸模式" },
    { id: "blocks" as TerminalMode, icon: Blocks, label: "命令块" },
    { id: "split" as TerminalMode, icon: LayoutGrid, label: "四分割" },
  ];

  return (
    <div className="flex items-center gap-1 bg-secondary/50 rounded-lg p-1">
      <button
        onClick={onToggleSidebar}
        className={cn(
          "w-7 h-7 rounded flex items-center justify-center transition-all",
          sidebarVisible
            ? "bg-primary/20 text-primary"
            : "text-muted-foreground hover:text-foreground hover:bg-secondary"
        )}
        title="Toggle Sidebar (Ctrl+B)"
      >
        <PanelLeft className="w-4 h-4" />
      </button>

      <div className="w-px h-5 bg-border mx-1" />

      {modes.map((m) => (
        <button
          key={m.id}
          onClick={() => onModeChange(m.id)}
          className={cn(
            "w-7 h-7 rounded flex items-center justify-center transition-all",
            mode === m.id
              ? "bg-primary/20 text-primary"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary"
          )}
          title={m.label}
        >
          <m.icon className="w-4 h-4" />
        </button>
      ))}
    </div>
  );
};
