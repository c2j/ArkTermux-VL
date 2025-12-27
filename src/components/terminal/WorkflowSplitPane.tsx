import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { cn } from "@/lib/utils";
import { TerminalTheme } from "./terminalThemes";

interface PaneData {
  id: string;
  command?: string;
  output: string[];
  currentDirectory?: string;
}

interface WorkflowSplitPaneProps {
  panes: PaneData[];
  activePaneId: string;
  onPaneFocus: (paneId: string) => void;
  theme?: TerminalTheme;
}

const SinglePane = ({
  pane,
  isActive,
  onFocus,
  theme,
}: {
  pane: PaneData;
  isActive: boolean;
  onFocus: () => void;
  theme?: TerminalTheme;
}) => {
  return (
    <div
      onClick={onFocus}
      className={cn(
        "h-full overflow-hidden flex flex-col cursor-text transition-all",
        isActive && "ring-1"
      )}
      style={{
        backgroundColor: theme?.background,
        color: theme?.foreground,
        boxShadow: isActive ? `inset 0 0 0 1px ${theme?.green}40` : undefined,
      }}
    >
      {/* Pane content */}
      <div className="flex-1 overflow-y-auto p-3 font-mono text-sm">
        {pane.command && (
          <div className="flex items-start gap-2 mb-2">
            <span style={{ color: theme?.green }}>$</span>
            <span style={{ color: theme?.foreground }}>{pane.command}</span>
          </div>
        )}
        <div
          className="text-xs leading-relaxed"
          style={{ color: theme?.brightBlack }}
        >
          {pane.output.map((line, idx) => (
            <div key={idx}>{line}</div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const WorkflowSplitPane = ({
  panes,
  activePaneId,
  onPaneFocus,
  theme,
}: WorkflowSplitPaneProps) => {
  if (panes.length < 2) {
    return panes[0] ? (
      <SinglePane
        pane={panes[0]}
        isActive={true}
        onFocus={() => onPaneFocus(panes[0].id)}
        theme={theme}
      />
    ) : null;
  }

  return (
    <ResizablePanelGroup direction="horizontal" className="h-full">
      <ResizablePanel defaultSize={50} minSize={20}>
        <SinglePane
          pane={panes[0]}
          isActive={panes[0].id === activePaneId}
          onFocus={() => onPaneFocus(panes[0].id)}
          theme={theme}
        />
      </ResizablePanel>
      <ResizableHandle 
        className="w-px bg-transparent hover:bg-primary/30 transition-colors"
        style={{ backgroundColor: `${theme?.brightBlack}20` }}
      />
      <ResizablePanel defaultSize={50} minSize={20}>
        <SinglePane
          pane={panes[1]}
          isActive={panes[1].id === activePaneId}
          onFocus={() => onPaneFocus(panes[1].id)}
          theme={theme}
        />
      </ResizablePanel>
    </ResizablePanelGroup>
  );
};
