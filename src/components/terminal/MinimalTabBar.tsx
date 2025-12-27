import { useState } from "react";
import { Plus, X, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { TerminalTheme } from "./terminalThemes";

interface Tab {
  id: string;
  name: string;
}

interface MinimalTabBarProps {
  tabs: Tab[];
  activeTabId: string;
  onTabSelect: (tabId: string) => void;
  onTabClose: (tabId: string) => void;
  onNewTab: () => void;
  onSearch?: () => void;
  theme?: TerminalTheme;
  className?: string;
}

export const MinimalTabBar = ({
  tabs,
  activeTabId,
  onTabSelect,
  onTabClose,
  onNewTab,
  onSearch,
  theme,
  className,
}: MinimalTabBarProps) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className={cn(
        "h-6 flex items-center justify-between px-2 transition-all duration-200",
        isHovered ? "opacity-100" : "opacity-40",
        className
      )}
      style={{
        backgroundColor: theme ? `${theme.background}` : undefined,
        borderBottom: `1px solid ${theme?.brightBlack || "hsl(var(--border))"}20`,
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-center gap-0.5 overflow-x-auto">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={cn(
              "group flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer transition-all",
              tab.id === activeTabId
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            style={{
              color: tab.id === activeTabId ? theme?.foreground : theme?.brightBlack,
              backgroundColor: tab.id === activeTabId ? `${theme?.brightBlack}30` : undefined,
            }}
            onClick={() => onTabSelect(tab.id)}
          >
            <span>{tab.name}</span>
            {tab.id === activeTabId && (
              <span 
                className="w-1 h-1 rounded-full"
                style={{ backgroundColor: theme?.green || "hsl(var(--primary))" }}
              />
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onTabClose(tab.id);
              }}
              className="opacity-0 group-hover:opacity-100 hover:text-destructive transition-all"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          </div>
        ))}
        
        <button
          onClick={onNewTab}
          className="w-4 h-4 rounded flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
          style={{ color: theme?.brightBlack }}
        >
          <Plus className="w-2.5 h-2.5" />
        </button>
      </div>

      {onSearch && (
        <button
          onClick={onSearch}
          className="w-4 h-4 rounded flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
          style={{ color: theme?.brightBlack }}
        >
          <Search className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};
