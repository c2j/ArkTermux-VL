import { cn } from "@/lib/utils";
import { TerminalTheme } from "./terminalThemes";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";

interface CommandBlock {
  id: string;
  command: string;
  output: string[];
  status?: "success" | "error" | "running";
  timestamp?: string;
}

interface DebugCommandBlocksProps {
  blocks: CommandBlock[];
  className?: string;
  theme?: TerminalTheme;
}

export const DebugCommandBlocks = ({
  blocks,
  className,
  theme,
}: DebugCommandBlocksProps) => {
  return (
    <div
      className={cn("h-full overflow-y-auto p-4 space-y-3", className)}
      style={{ backgroundColor: theme?.background }}
    >
      {blocks.map((block) => {
        const isError = block.status === "error";
        const isRunning = block.status === "running";
        const isSuccess = block.status === "success";

        return (
          <div
            key={block.id}
            className={cn(
              "rounded-lg border overflow-hidden transition-all"
            )}
            style={{
              backgroundColor: isError 
                ? `${theme?.red}08` 
                : theme?.black || "hsl(var(--card))",
              borderColor: isError 
                ? `${theme?.red}40` 
                : isRunning 
                ? `${theme?.green}40`
                : `${theme?.brightBlack}30`,
              boxShadow: isRunning ? `0 0 20px ${theme?.green}15` : undefined,
            }}
          >
            {/* Block header */}
            <div
              className="flex items-center justify-between px-4 py-2 border-b"
              style={{
                backgroundColor: `${theme?.brightBlack}15`,
                borderColor: `${theme?.brightBlack}20`,
              }}
            >
              <div className="flex items-center gap-2 font-mono">
                <span className="text-sm" style={{ color: theme?.green }}>
                  $
                </span>
                <span className="text-sm" style={{ color: theme?.foreground }}>
                  {block.command}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {isRunning && (
                  <>
                    <Loader2 
                      className="w-3 h-3 animate-spin" 
                      style={{ color: theme?.green }}
                    />
                    <span className="text-[10px]" style={{ color: theme?.green }}>
                      Running
                    </span>
                  </>
                )}
                {isSuccess && (
                  <CheckCircle2 
                    className="w-3 h-3" 
                    style={{ color: theme?.green }}
                  />
                )}
                {isError && (
                  <>
                    <XCircle 
                      className="w-3 h-3" 
                      style={{ color: theme?.red }}
                    />
                    <span className="text-[10px]" style={{ color: theme?.red }}>
                      Failed
                    </span>
                  </>
                )}
                {block.timestamp && !isRunning && (
                  <span className="text-[10px]" style={{ color: theme?.brightBlack }}>
                    {block.timestamp}
                  </span>
                )}
              </div>
            </div>

            {/* Block output */}
            <div
              className="p-4 font-mono text-xs leading-relaxed"
              style={{ 
                color: isError ? theme?.red : theme?.foreground 
              }}
            >
              {block.output.map((line, index) => (
                <div key={index}>{line}</div>
              ))}
              {isRunning && (
                <span
                  className="inline-block w-2 h-3 mt-1 animate-pulse"
                  style={{ backgroundColor: theme?.cursor }}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
