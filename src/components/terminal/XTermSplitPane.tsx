/**
 * XTerm Split Pane Component
 * Multiple xterm instances in split layout
 */

import React, { useRef, forwardRef, useImperativeHandle } from "react";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { XTermPane, XTermPaneRef } from "./XTermPane";
import { TerminalTheme } from "./terminalThemes";
import { cn } from "@/lib/utils";

interface SplitPaneData {
  id: string;
  cwd?: string;
}

export interface XTermSplitPaneRef {
  /** Execute command in all panes */
  broadcastCommand: (command: string) => void;
}

interface XTermSplitPaneProps {
  layout: "horizontal" | "vertical" | "quad";
  panes: SplitPaneData[];
  activePaneId: string;
  onPaneFocus: (paneId: string) => void;
  theme?: TerminalTheme;
  fontSize?: number;
  fontFamily?: string;
  cursorStyle?: "block" | "underline" | "bar";
  cursorBlink?: boolean;
}

export const XTermSplitPane = forwardRef<XTermSplitPaneRef, XTermSplitPaneProps>(({
  layout,
  panes,
  activePaneId,
  onPaneFocus,
  theme,
  fontSize = 14,
  fontFamily = "JetBrains Mono, Menlo, Monaco, monospace",
  cursorStyle = "block",
  cursorBlink = true,
}, ref) => {
  // Store refs for all panes
  const paneRefs = useRef<Map<string, XTermPaneRef>>(new Map());

  // Expose broadcast method
  useImperativeHandle(ref, () => ({
    broadcastCommand: (command: string) => {
      paneRefs.current.forEach((paneRef) => {
        paneRef.executeCommand(command);
      });
    },
  }), []);

  const setRef = (paneId: string) => (el: XTermPaneRef | null) => {
    if (el) {
      paneRefs.current.set(paneId, el);
    } else {
      paneRefs.current.delete(paneId);
    }
  };

  const renderPane = (pane: SplitPaneData) => (
    <XTermPane
      key={pane.id}
      ref={setRef(pane.id)}
      id={pane.id}
      theme={theme}
      isActive={pane.id === activePaneId}
      onFocus={() => onPaneFocus(pane.id)}
      fontSize={fontSize}
      fontFamily={fontFamily}
      cursorStyle={cursorStyle}
      cursorBlink={cursorBlink}
      cwd={pane.cwd || "~/arktermux"}
    />
  );

  // Horizontal split (2 panes side by side)
  if (layout === "horizontal" && panes.length >= 2) {
    return (
      <ResizablePanelGroup direction="horizontal" className="h-full">
        <ResizablePanel defaultSize={50} minSize={20}>
          <div 
            className={cn(
              "h-full",
              activePaneId === panes[0].id && "ring-1 ring-inset"
            )}
            style={{ 
              boxShadow: activePaneId === panes[0].id 
                ? `inset 0 0 0 1px ${theme?.cyan || "#58a6ff"}40` 
                : undefined 
            }}
          >
            {renderPane(panes[0])}
          </div>
        </ResizablePanel>
        <ResizableHandle 
          className="w-[3px] transition-all duration-150 hover:w-[5px] cursor-col-resize group relative"
          style={{ backgroundColor: theme?.brightBlack || "#484f58" }}
        >
          <div 
            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
            style={{ backgroundColor: theme?.cyan || "#58a6ff" }}
          />
        </ResizableHandle>
        <ResizablePanel defaultSize={50} minSize={20}>
          <div 
            className={cn(
              "h-full",
              activePaneId === panes[1].id && "ring-1 ring-inset"
            )}
            style={{ 
              boxShadow: activePaneId === panes[1].id 
                ? `inset 0 0 0 1px ${theme?.cyan || "#58a6ff"}40` 
                : undefined 
            }}
          >
            {renderPane(panes[1])}
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    );
  }

  // Vertical split (2 panes stacked)
  if (layout === "vertical" && panes.length >= 2) {
    return (
      <ResizablePanelGroup direction="vertical" className="h-full">
        <ResizablePanel defaultSize={50} minSize={20}>
          <div 
            className={cn(
              "h-full",
              activePaneId === panes[0].id && "ring-1 ring-inset"
            )}
            style={{ 
              boxShadow: activePaneId === panes[0].id 
                ? `inset 0 0 0 1px ${theme?.cyan || "#58a6ff"}40` 
                : undefined 
            }}
          >
            {renderPane(panes[0])}
          </div>
        </ResizablePanel>
        <ResizableHandle 
          className="h-[3px] transition-all duration-150 hover:h-[5px] cursor-row-resize group relative"
          style={{ backgroundColor: theme?.brightBlack || "#484f58" }}
        >
          <div 
            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
            style={{ backgroundColor: theme?.cyan || "#58a6ff" }}
          />
        </ResizableHandle>
        <ResizablePanel defaultSize={50} minSize={20}>
          <div 
            className={cn(
              "h-full",
              activePaneId === panes[1].id && "ring-1 ring-inset"
            )}
            style={{ 
              boxShadow: activePaneId === panes[1].id 
                ? `inset 0 0 0 1px ${theme?.cyan || "#58a6ff"}40` 
                : undefined 
            }}
          >
            {renderPane(panes[1])}
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    );
  }

  // Quad split (4 panes in 2x2 grid)
  if (layout === "quad" && panes.length >= 4) {
    return (
      <ResizablePanelGroup direction="vertical" className="h-full">
        <ResizablePanel defaultSize={50} minSize={20}>
          <ResizablePanelGroup direction="horizontal">
            <ResizablePanel defaultSize={50} minSize={20}>
              <div 
                className={cn(
                  "h-full",
                  activePaneId === panes[0].id && "ring-1 ring-inset"
                )}
                style={{ 
                  boxShadow: activePaneId === panes[0].id 
                    ? `inset 0 0 0 1px ${theme?.cyan || "#58a6ff"}40` 
                    : undefined 
                }}
              >
                {renderPane(panes[0])}
              </div>
            </ResizablePanel>
            <ResizableHandle 
              className="w-[3px] transition-all duration-150 hover:w-[5px] cursor-col-resize group relative"
              style={{ backgroundColor: theme?.brightBlack || "#484f58" }}
            >
              <div 
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                style={{ backgroundColor: theme?.cyan || "#58a6ff" }}
              />
            </ResizableHandle>
            <ResizablePanel defaultSize={50} minSize={20}>
              <div 
                className={cn(
                  "h-full",
                  activePaneId === panes[1].id && "ring-1 ring-inset"
                )}
                style={{ 
                  boxShadow: activePaneId === panes[1].id 
                    ? `inset 0 0 0 1px ${theme?.cyan || "#58a6ff"}40` 
                    : undefined 
                }}
              >
                {renderPane(panes[1])}
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
        <ResizableHandle 
          className="h-[3px] transition-all duration-150 hover:h-[5px] cursor-row-resize group relative"
          style={{ backgroundColor: theme?.brightBlack || "#484f58" }}
        >
          <div 
            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
            style={{ backgroundColor: theme?.cyan || "#58a6ff" }}
          />
        </ResizableHandle>
        <ResizablePanel defaultSize={50} minSize={20}>
          <ResizablePanelGroup direction="horizontal">
            <ResizablePanel defaultSize={50} minSize={20}>
              <div 
                className={cn(
                  "h-full",
                  activePaneId === panes[2].id && "ring-1 ring-inset"
                )}
                style={{ 
                  boxShadow: activePaneId === panes[2].id 
                    ? `inset 0 0 0 1px ${theme?.cyan || "#58a6ff"}40` 
                    : undefined 
                }}
              >
                {renderPane(panes[2])}
              </div>
            </ResizablePanel>
            <ResizableHandle 
              className="w-[3px] transition-all duration-150 hover:w-[5px] cursor-col-resize group relative"
              style={{ backgroundColor: theme?.brightBlack || "#484f58" }}
            >
              <div 
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                style={{ backgroundColor: theme?.cyan || "#58a6ff" }}
              />
            </ResizableHandle>
            <ResizablePanel defaultSize={50} minSize={20}>
              <div 
                className={cn(
                  "h-full",
                  activePaneId === panes[3].id && "ring-1 ring-inset"
                )}
                style={{ 
                  boxShadow: activePaneId === panes[3].id 
                    ? `inset 0 0 0 1px ${theme?.cyan || "#58a6ff"}40` 
                    : undefined 
                }}
              >
                {renderPane(panes[3])}
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>
    );
  }

  // Single pane fallback
  return (
    <div className="h-full">
      {panes[0] && renderPane(panes[0])}
    </div>
  );
});
