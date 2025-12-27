import { useState, KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

interface TerminalInputProps {
  onSubmit: (command: string) => void;
  currentDirectory?: string;
  disabled?: boolean;
  className?: string;
}

export const TerminalInput = ({
  onSubmit,
  currentDirectory = "~",
  disabled = false,
  className,
}: TerminalInputProps) => {
  const [value, setValue] = useState("");

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && value.trim()) {
      onSubmit(value.trim());
      setValue("");
    }
  };

  return (
    <div
      className={cn(
        "bg-card/80 border-t border-border px-4 py-3",
        className
      )}
    >
      <div className="flex items-center gap-3 font-mono">
        <span className="text-xs text-muted-foreground">{currentDirectory}</span>
        <span className="text-terminal-prompt">$</span>
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Enter command..."
          className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/50 outline-none"
          autoFocus
        />
        <span className="w-2 h-4 bg-primary/70 terminal-cursor" />
      </div>
    </div>
  );
};
