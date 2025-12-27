import { cn } from "@/lib/utils";
import { TerminalTheme } from "./terminalThemes";

interface CommandBlock {
  id: string;
  command: string;
  output: string[];
  isRunning?: boolean;
  timestamp?: string;
}

interface CommandBlockPaneProps {
  blocks: CommandBlock[];
  className?: string;
  theme?: TerminalTheme;
}

export const CommandBlockPane = ({
  blocks,
  className,
  theme,
}: CommandBlockPaneProps) => {
  const bgStyle = theme ? { backgroundColor: theme.background } : {};

  return (
    <div
      className={cn("h-full overflow-y-auto p-4 space-y-3", className)}
      style={bgStyle}
    >
      {blocks.map((block) => (
        <div
          key={block.id}
          className={cn(
            "rounded-lg border overflow-hidden transition-all",
            !theme && "bg-card/50",
            block.isRunning && !theme && "border-primary/40 shadow-[0_0_20px_hsl(var(--primary)/0.15)]",
            !block.isRunning && !theme && "border-border"
          )}
          style={
            theme
              ? {
                  backgroundColor: theme.black,
                  borderColor: block.isRunning ? theme.green : theme.brightBlack,
                  boxShadow: block.isRunning ? `0 0 20px ${theme.green}30` : undefined,
                }
              : {}
          }
        >
          {/* Block header */}
          <div
            className="flex items-center justify-between px-4 py-2 border-b"
            style={
              theme
                ? {
                    backgroundColor: `${theme.brightBlack}30`,
                    borderColor: `${theme.brightBlack}50`,
                  }
                : {}
            }
          >
            <div className="flex items-center gap-2 font-mono">
              <span
                className="text-sm"
                style={theme ? { color: theme.green } : {}}
              >
                $
              </span>
              <span
                className="text-sm"
                style={theme ? { color: theme.foreground } : {}}
              >
                {block.command}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {block.isRunning && (
                <>
                  <span
                    className="w-2 h-2 rounded-full animate-pulse"
                    style={theme ? { backgroundColor: theme.green } : {}}
                  />
                  <span
                    className="text-[10px]"
                    style={theme ? { color: theme.green } : {}}
                  >
                    Running
                  </span>
                </>
              )}
              {block.timestamp && !block.isRunning && (
                <span
                  className="text-[10px]"
                  style={theme ? { color: theme.brightBlack } : {}}
                >
                  {block.timestamp}
                </span>
              )}
            </div>
          </div>

          {/* Block output */}
          <div
            className="p-4 font-mono text-xs leading-relaxed"
            style={theme ? { color: theme.foreground } : {}}
          >
            {block.output.map((line, index) => (
              <div key={index}>{line}</div>
            ))}
            {block.isRunning && (
              <span
                className="inline-block w-2 h-3 terminal-cursor mt-1"
                style={theme ? { backgroundColor: theme.cursor } : {}}
              />
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
