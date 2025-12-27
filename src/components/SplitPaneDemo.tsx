import { motion } from "framer-motion";

const PaneContent = ({
  title,
  lines,
  accent = false,
}: {
  title: string;
  lines: string[];
  accent?: boolean;
}) => (
  <div className="h-full flex flex-col">
    <div className="text-xs text-muted-foreground mb-2 font-mono">{title}</div>
    <div className="flex-1 font-mono text-xs space-y-1">
      {lines.map((line, i) => (
        <div
          key={i}
          className={accent && i === 0 ? "text-terminal-prompt" : "text-muted-foreground"}
        >
          {line}
        </div>
      ))}
    </div>
  </div>
);

export const SplitPaneDemo = () => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      whileInView={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6 }}
      viewport={{ once: true }}
      className="rounded-xl border border-border bg-card overflow-hidden shadow-card"
    >
      {/* Window header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-secondary/50">
        <div className="flex gap-2">
          <div className="w-3 h-3 rounded-full bg-terminal-red" />
          <div className="w-3 h-3 rounded-full bg-terminal-yellow" />
          <div className="w-3 h-3 rounded-full bg-terminal-green" />
        </div>
        <div className="flex-1 flex justify-center gap-2">
          <div className="px-3 py-1 rounded bg-primary/20 text-primary text-xs font-mono">
            main.rs
          </div>
          <div className="px-3 py-1 rounded bg-secondary text-muted-foreground text-xs font-mono">
            tests
          </div>
          <div className="px-3 py-1 rounded bg-secondary text-muted-foreground text-xs font-mono">
            logs
          </div>
        </div>
      </div>

      {/* Four panes */}
      <div className="grid grid-cols-2 divide-x divide-border">
        <div className="divide-y divide-border">
          <div className="p-4 h-32 bg-card">
            <PaneContent
              title="// Editor"
              lines={[
                "$ vim src/main.rs",
                "fn main() {",
                '    println!("Hello, ArkTermux!");',
                "}",
              ]}
              accent
            />
          </div>
          <div className="p-4 h-32 bg-card/50">
            <PaneContent
              title="// System Monitor"
              lines={[
                "$ htop",
                "CPU: ██████░░░░ 58%",
                "MEM: ████░░░░░░ 42%",
                "SWP: █░░░░░░░░░  8%",
              ]}
            />
          </div>
        </div>
        <div className="divide-y divide-border">
          <div className="p-4 h-32 bg-card/50">
            <PaneContent
              title="// Tests"
              lines={[
                "$ cargo test",
                "Running 42 tests...",
                "test result: ok. 42 passed",
                "✓ All tests passed",
              ]}
            />
          </div>
          <div className="p-4 h-32 bg-card">
            <PaneContent
              title="// Git Status"
              lines={[
                "$ git status",
                "On branch feature/ark",
                "modified: src/ui.rs",
                "modified: src/pty.rs",
              ]}
            />
          </div>
        </div>
      </div>

      {/* Bottom input */}
      <div className="px-4 py-3 border-t border-border bg-secondary/30 font-mono text-sm">
        <span className="text-terminal-prompt">$</span>
        <span className="ml-2 text-foreground">cargo run</span>
        <span className="w-2 h-4 bg-primary inline-block ml-1 terminal-cursor" />
      </div>
    </motion.div>
  );
};
