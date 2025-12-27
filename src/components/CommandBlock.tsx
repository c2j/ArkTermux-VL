import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface CommandBlockProps {
  command: string;
  output: string[];
  isRunning?: boolean;
  className?: string;
}

export const CommandBlock = ({
  command,
  output,
  isRunning = false,
  className,
}: CommandBlockProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      whileInView={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
      viewport={{ once: true }}
      className={cn(
        "rounded-lg border border-border bg-card/50 overflow-hidden",
        isRunning && "border-primary/30 border-glow",
        className
      )}
    >
      <div className="flex items-center justify-between px-4 py-2 border-b border-border/50 bg-secondary/30">
        <div className="flex items-center gap-2">
          <span className="text-terminal-prompt font-mono text-sm">$</span>
          <span className="text-foreground font-mono text-sm">{command}</span>
        </div>
        {isRunning && (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-terminal-green animate-pulse" />
            <span className="text-xs text-terminal-green">Running</span>
          </div>
        )}
      </div>
      <div className="p-4 font-mono text-xs text-muted-foreground">
        {output.map((line, i) => (
          <div key={i} className="leading-relaxed">
            {line}
          </div>
        ))}
        {isRunning && (
          <span className="inline-block w-2 h-3 bg-primary/70 terminal-cursor mt-1" />
        )}
      </div>
    </motion.div>
  );
};
