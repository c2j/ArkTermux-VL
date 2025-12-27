import { cn } from "@/lib/utils";
import { TerminalTheme } from "./terminalThemes";

interface CommandOutput {
  command: string;
  output: string[];
  timestamp?: string;
}

interface TerminalPaneProps {
  id: string;
  history: CommandOutput[];
  currentDirectory?: string;
  isActive?: boolean;
  onFocus?: () => void;
  className?: string;
  theme?: TerminalTheme;
}

export const TerminalPane = ({
  id,
  history,
  currentDirectory = "~",
  isActive = false,
  onFocus,
  className,
  theme,
}: TerminalPaneProps) => {
  const themeStyles = theme
    ? {
        backgroundColor: theme.background,
        color: theme.foreground,
      }
    : {};

  return (
    <div
      onClick={onFocus}
      className={cn(
        "h-full overflow-hidden flex flex-col transition-all cursor-text",
        !theme && "bg-background/50",
        isActive && "ring-1 ring-primary/30",
        className
      )}
      style={themeStyles}
    >
      {/* Pane header */}
      <div
        className="px-3 py-1.5 border-b border-border/50 flex items-center justify-between"
        style={theme ? { backgroundColor: `${theme.background}`, borderColor: `${theme.brightBlack}40` } : {}}
      >
        <div className="flex items-center gap-2">
          <span
            className="text-[10px] font-mono"
            style={theme ? { color: theme.cyan } : {}}
          >
            {currentDirectory}
          </span>
          {isActive && (
            <span
              className="text-[10px] px-1.5 py-0.5 rounded"
              style={
                theme
                  ? { backgroundColor: `${theme.green}30`, color: theme.green }
                  : {}
              }
            >
              active
            </span>
          )}
        </div>
      </div>

      {/* Terminal content */}
      <div className="flex-1 overflow-y-auto p-3 font-mono text-sm">
        {history.map((item, index) => (
          <div key={index} className="mb-3">
            {/* Command line */}
            <div className="flex items-start gap-2">
              <span style={theme ? { color: theme.green } : {}} className={!theme ? "text-terminal-prompt" : ""}>
                $
              </span>
              <span style={theme ? { color: theme.foreground } : {}} className={!theme ? "text-foreground" : ""}>
                {item.command}
              </span>
            </div>
            {/* Output */}
            <div
              className="mt-1 text-xs leading-relaxed"
              style={theme ? { color: theme.brightBlack } : {}}
            >
              {item.output.map((line, lineIndex) => (
                <div key={lineIndex}>{line}</div>
              ))}
            </div>
          </div>
        ))}
        {/* Blinking cursor */}
        <div className="flex items-center gap-2">
          <span style={theme ? { color: theme.green } : {}} className={!theme ? "text-terminal-prompt" : ""}>
            $
          </span>
          <span
            className="w-2 h-4 animate-pulse"
            style={theme ? { backgroundColor: theme.cursor } : {}}
          />
        </div>
      </div>
    </div>
  );
};
