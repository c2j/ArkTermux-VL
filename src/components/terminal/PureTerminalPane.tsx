import { cn } from "@/lib/utils";
import { TerminalTheme } from "./terminalThemes";

interface CommandBlock {
  id: string;
  command: string;
  output: string[];
  status?: "success" | "error" | "running";
  timestamp?: string;
}

interface PureTerminalPaneProps {
  blocks: CommandBlock[];
  className?: string;
  theme?: TerminalTheme;
}

export const PureTerminalPane = ({
  blocks,
  className,
  theme,
}: PureTerminalPaneProps) => {
  const bgStyle = theme ? { backgroundColor: theme.background, color: theme.foreground } : {};

  return (
    <div
      className={cn("h-full overflow-y-auto font-mono text-sm", className)}
      style={bgStyle}
    >
      {blocks.map((block, index) => (
        <div
          key={block.id}
          className={cn(
            "px-6 py-4 transition-all",
            index < blocks.length - 1 && "border-b"
          )}
          style={{
            borderColor: theme ? `${theme.brightBlack}15` : undefined,
          }}
        >
          {/* Command line */}
          <div className="flex items-center gap-2">
            <span
              className="text-xs"
              style={{ color: theme?.green || "hsl(var(--primary))" }}
            >
              $
            </span>
            <span style={{ color: theme?.foreground }}>
              {block.command}
            </span>
          </div>
          
          {/* Output */}
          <div
            className="mt-2 text-xs leading-relaxed pl-4"
            style={{ color: theme?.brightBlack || "hsl(var(--muted-foreground))" }}
          >
            {block.output.map((line, lineIndex) => (
              <div key={lineIndex}>{line}</div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
