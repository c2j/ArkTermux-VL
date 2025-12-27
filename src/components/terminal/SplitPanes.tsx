import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { TerminalPane } from "./TerminalPane";
import { TerminalTheme } from "./terminalThemes";

interface PaneData {
  id: string;
  history: { command: string; output: string[] }[];
  currentDirectory?: string;
}

interface SplitPanesProps {
  layout: "horizontal" | "vertical" | "quad";
  panes: PaneData[];
  activePaneId: string;
  onPaneFocus: (paneId: string) => void;
  theme?: TerminalTheme;
}

export const SplitPanes = ({
  layout,
  panes,
  activePaneId,
  onPaneFocus,
  theme,
}: SplitPanesProps) => {
  if (layout === "horizontal" && panes.length >= 2) {
    return (
      <ResizablePanelGroup direction="horizontal" className="h-full">
        <ResizablePanel defaultSize={50} minSize={20}>
          <TerminalPane
            {...panes[0]}
            isActive={panes[0].id === activePaneId}
            onFocus={() => onPaneFocus(panes[0].id)}
            theme={theme}
          />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={50} minSize={20}>
          <TerminalPane
            {...panes[1]}
            isActive={panes[1].id === activePaneId}
            onFocus={() => onPaneFocus(panes[1].id)}
            theme={theme}
          />
        </ResizablePanel>
      </ResizablePanelGroup>
    );
  }

  if (layout === "vertical" && panes.length >= 2) {
    return (
      <ResizablePanelGroup direction="vertical" className="h-full">
        <ResizablePanel defaultSize={50} minSize={20}>
          <TerminalPane
            {...panes[0]}
            isActive={panes[0].id === activePaneId}
            onFocus={() => onPaneFocus(panes[0].id)}
            theme={theme}
          />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={50} minSize={20}>
          <TerminalPane
            {...panes[1]}
            isActive={panes[1].id === activePaneId}
            onFocus={() => onPaneFocus(panes[1].id)}
            theme={theme}
          />
        </ResizablePanel>
      </ResizablePanelGroup>
    );
  }

  if (layout === "quad" && panes.length >= 4) {
    return (
      <ResizablePanelGroup direction="vertical" className="h-full">
        <ResizablePanel defaultSize={50} minSize={20}>
          <ResizablePanelGroup direction="horizontal">
            <ResizablePanel defaultSize={50} minSize={20}>
              <TerminalPane
                {...panes[0]}
                isActive={panes[0].id === activePaneId}
                onFocus={() => onPaneFocus(panes[0].id)}
                theme={theme}
              />
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={50} minSize={20}>
              <TerminalPane
                {...panes[1]}
                isActive={panes[1].id === activePaneId}
                onFocus={() => onPaneFocus(panes[1].id)}
                theme={theme}
              />
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={50} minSize={20}>
          <ResizablePanelGroup direction="horizontal">
            <ResizablePanel defaultSize={50} minSize={20}>
              <TerminalPane
                {...panes[2]}
                isActive={panes[2].id === activePaneId}
                onFocus={() => onPaneFocus(panes[2].id)}
                theme={theme}
              />
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={50} minSize={20}>
              <TerminalPane
                {...panes[3]}
                isActive={panes[3].id === activePaneId}
                onFocus={() => onPaneFocus(panes[3].id)}
                theme={theme}
              />
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>
    );
  }

  // Single pane fallback
  return (
    <div className="h-full">
      {panes[0] && (
        <TerminalPane
          {...panes[0]}
          isActive={true}
          onFocus={() => onPaneFocus(panes[0].id)}
          theme={theme}
        />
      )}
    </div>
  );
};
