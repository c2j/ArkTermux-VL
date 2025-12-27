import { useState } from "react";
import { Palette, Check } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { terminalThemes, TerminalTheme } from "./terminalThemes";

interface ThemeSwitcherProps {
  currentTheme: TerminalTheme;
  onThemeChange: (theme: TerminalTheme) => void;
}

export const ThemeSwitcher = ({ currentTheme, onThemeChange }: ThemeSwitcherProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <Palette className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{currentTheme.name}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0 bg-card border-border" align="end">
        <div className="p-3 border-b border-border">
          <h4 className="text-sm font-medium text-foreground">Terminal Theme</h4>
          <p className="text-xs text-muted-foreground mt-1">
            Choose a color scheme for your terminal
          </p>
        </div>
        <ScrollArea className="h-[320px]">
          <div className="p-2 space-y-1">
            {terminalThemes.map((theme) => (
              <button
                key={theme.id}
                onClick={() => {
                  onThemeChange(theme);
                  setOpen(false);
                }}
                className={cn(
                  "w-full flex items-center gap-3 p-2 rounded-md transition-colors",
                  "hover:bg-secondary/50",
                  currentTheme.id === theme.id && "bg-primary/10"
                )}
              >
                {/* Theme color preview */}
                <div
                  className="w-12 h-8 rounded-md border border-border overflow-hidden flex-shrink-0"
                  style={{ backgroundColor: theme.background }}
                >
                  <div className="h-full flex flex-col justify-center px-1.5 gap-0.5">
                    <div className="flex gap-0.5">
                      <div
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: theme.red }}
                      />
                      <div
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: theme.yellow }}
                      />
                      <div
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: theme.green }}
                      />
                    </div>
                    <div
                      className="text-[6px] font-mono leading-none truncate"
                      style={{ color: theme.foreground }}
                    >
                      $ ls -la
                    </div>
                    <div
                      className="text-[5px] font-mono leading-none truncate"
                      style={{ color: theme.cyan }}
                    >
                      output
                    </div>
                  </div>
                </div>

                <div className="flex-1 text-left">
                  <div className="text-sm font-medium text-foreground">
                    {theme.name}
                  </div>
                  <div className="flex gap-1 mt-1">
                    {[theme.red, theme.green, theme.yellow, theme.blue, theme.magenta, theme.cyan].map(
                      (color, i) => (
                        <div
                          key={i}
                          className="w-3 h-3 rounded-sm"
                          style={{ backgroundColor: color }}
                        />
                      )
                    )}
                  </div>
                </div>

                {currentTheme.id === theme.id && (
                  <Check className="w-4 h-4 text-primary flex-shrink-0" />
                )}
              </button>
            ))}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
};
