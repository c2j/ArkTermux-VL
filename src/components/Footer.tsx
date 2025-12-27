import { Terminal, Github, Twitter } from "lucide-react";

export const Footer = () => {
  return (
    <footer className="py-12 border-t border-border">
      <div className="container px-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Terminal className="w-5 h-5 text-primary" />
            </div>
            <span className="text-lg font-bold">
              Ark<span className="text-primary">Termux</span>
            </span>
          </div>

          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#" className="hover:text-primary transition-colors">文档</a>
            <a href="#" className="hover:text-primary transition-colors">更新日志</a>
            <a href="#" className="hover:text-primary transition-colors">贡献指南</a>
            <a href="#" className="hover:text-primary transition-colors">许可证</a>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="#"
              className="p-2 rounded-lg bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors"
            >
              <Github className="w-5 h-5" />
            </a>
            <a
              href="#"
              className="p-2 rounded-lg bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors"
            >
              <Twitter className="w-5 h-5" />
            </a>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-border/50 text-center text-sm text-muted-foreground">
          <p>© 2024 ArkTermux. Built with Rust, Tauri & React.</p>
          <p className="mt-1 font-mono text-xs">MIT License • Open Source</p>
        </div>
      </div>
    </footer>
  );
};
