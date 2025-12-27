import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface TerminalWindowProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  showControls?: boolean;
  variant?: "default" | "minimal";
}

export const TerminalWindow = ({
  children,
  className,
  title = "Terminal",
  showControls = true,
  variant = "default",
}: TerminalWindowProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      viewport={{ once: true }}
      className={cn(
        "rounded-xl border border-border bg-card overflow-hidden",
        variant === "default" && "shadow-card",
        className
      )}
    >
      {showControls && (
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-secondary/50">
          <div className="flex gap-2">
            <div className="w-3 h-3 rounded-full bg-terminal-red" />
            <div className="w-3 h-3 rounded-full bg-terminal-yellow" />
            <div className="w-3 h-3 rounded-full bg-terminal-green" />
          </div>
          <span className="ml-4 text-xs text-muted-foreground font-mono">{title}</span>
        </div>
      )}
      <div className="p-4 font-mono text-sm">{children}</div>
    </motion.div>
  );
};

export const TerminalLine = ({
  prompt = "$",
  command,
  output,
  isActive = false,
}: {
  prompt?: string;
  command?: string;
  output?: string[];
  isActive?: boolean;
}) => {
  return (
    <div className="mb-2">
      {command && (
        <div className="flex items-center gap-2">
          <span className="text-terminal-prompt">{prompt}</span>
          <span className="text-foreground">{command}</span>
          {isActive && (
            <span className="w-2 h-4 bg-primary terminal-cursor" />
          )}
        </div>
      )}
      {output?.map((line, i) => (
        <div key={i} className="text-muted-foreground pl-4">
          {line}
        </div>
      ))}
    </div>
  );
};
