import { motion } from "framer-motion";
import { TerminalWindow, TerminalLine } from "./TerminalWindow";
import { CommandBlock } from "./CommandBlock";
import { SplitPaneDemo } from "./SplitPaneDemo";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const ModesSection = () => {
  return (
    <section className="py-24 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-radial from-primary/5 via-transparent to-transparent" />

      <div className="container px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-4">
            三种工作<span className="text-primary">模式</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            覆盖 90% 使用场景：日常编码、调试追踪、多任务并行
          </p>
        </motion.div>

        <Tabs defaultValue="immersive" className="max-w-4xl mx-auto">
          <TabsList className="grid w-full grid-cols-3 mb-8 bg-secondary/50 p-1">
            <TabsTrigger
              value="immersive"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-mono text-sm"
            >
              沉浸模式
            </TabsTrigger>
            <TabsTrigger
              value="blocks"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-mono text-sm"
            >
              命令块模式
            </TabsTrigger>
            <TabsTrigger
              value="split"
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-mono text-sm"
            >
              四分屏模式
            </TabsTrigger>
          </TabsList>

          <TabsContent value="immersive" className="mt-0">
            <TerminalWindow title="arktermux — zsh" className="min-h-[400px]">
              <TerminalLine
                command="ls -la"
                output={[
                  "total 48",
                  "drwxr-xr-x  12 dev  staff   384 Dec 24 10:00 .",
                  "drwxr-xr-x   5 dev  staff   160 Dec 24 09:00 ..",
                  "-rw-r--r--   1 dev  staff  1234 Dec 24 10:00 Cargo.toml",
                  "drwxr-xr-x   4 dev  staff   128 Dec 24 10:00 src",
                ]}
              />
              <TerminalLine
                command="cargo build --release"
                output={[
                  "   Compiling arktermux v0.1.0 (/Users/dev/arktermux)",
                  "    Finished release [optimized] target(s) in 12.34s",
                ]}
              />
              <TerminalLine command="" isActive />
            </TerminalWindow>
          </TabsContent>

          <TabsContent value="blocks" className="mt-0">
            <div className="space-y-4">
              <CommandBlock
                command="cargo build"
                output={[
                  "   Compiling arktermux v0.1.0",
                  "   Compiling tauri v2.0.0",
                  "    Finished dev [unoptimized + debuginfo] in 2.34s",
                ]}
              />
              <CommandBlock
                command="npm run dev"
                output={[
                  "> arktermux@0.1.0 dev",
                  "> tauri dev",
                  "",
                  "[Tauri] Building application...",
                  "[Vite] Dev server running at http://localhost:5173",
                ]}
                isRunning
              />
              <div className="rounded-lg border border-primary/30 bg-card/50 p-4 font-mono text-sm border-glow">
                <span className="text-terminal-prompt">$</span>
                <span className="ml-2 text-foreground">_</span>
                <span className="w-2 h-4 bg-primary inline-block ml-1 terminal-cursor" />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="split" className="mt-0">
            <SplitPaneDemo />
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
};
