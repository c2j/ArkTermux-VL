import { useState } from "react";
import { Settings, Monitor, Type, Palette, Keyboard, Bell, MousePointer2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";

interface TerminalSettingsData {
  fontSize: number;
  fontFamily: string;
  cursorStyle: "block" | "underline" | "bar";
  cursorBlink: boolean;
  scrollback: number;
  bellSound: boolean;
  copyOnSelect: boolean;
  wordWrap: boolean;
  ligatures: boolean;
  opacity: number;
}

interface TerminalSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: TerminalSettingsData;
  onSettingsChange: (settings: TerminalSettingsData) => void;
}

const fontFamilies = [
  { value: "JetBrains Mono", label: "JetBrains Mono" },
  { value: "Fira Code", label: "Fira Code" },
  { value: "SF Mono", label: "SF Mono" },
  { value: "Cascadia Code", label: "Cascadia Code" },
  { value: "Source Code Pro", label: "Source Code Pro" },
  { value: "Monaco", label: "Monaco" },
  { value: "Consolas", label: "Consolas" },
];

export const TerminalSettings = ({
  open,
  onOpenChange,
  settings,
  onSettingsChange,
}: TerminalSettingsProps) => {
  const updateSetting = <K extends keyof TerminalSettingsData>(
    key: K,
    value: TerminalSettingsData[K]
  ) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <Settings className="w-5 h-5" />
            Terminal Settings
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="appearance" className="w-full">
          <TabsList className="w-full grid grid-cols-3 bg-secondary">
            <TabsTrigger value="appearance" className="text-xs">
              <Palette className="w-3.5 h-3.5 mr-1.5" />
              Appearance
            </TabsTrigger>
            <TabsTrigger value="editor" className="text-xs">
              <Type className="w-3.5 h-3.5 mr-1.5" />
              Editor
            </TabsTrigger>
            <TabsTrigger value="behavior" className="text-xs">
              <MousePointer2 className="w-3.5 h-3.5 mr-1.5" />
              Behavior
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[350px] mt-4">
            <TabsContent value="appearance" className="space-y-6 mt-0">
              {/* Font Size */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm">Font Size</Label>
                  <span className="text-sm text-muted-foreground">{settings.fontSize}px</span>
                </div>
                <Slider
                  value={[settings.fontSize]}
                  onValueChange={([value]) => updateSetting("fontSize", value)}
                  min={10}
                  max={24}
                  step={1}
                  className="w-full"
                />
              </div>

              {/* Font Family */}
              <div className="space-y-3">
                <Label className="text-sm">Font Family</Label>
                <Select
                  value={settings.fontFamily}
                  onValueChange={(value) => updateSetting("fontFamily", value)}
                >
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {fontFamilies.map((font) => (
                      <SelectItem key={font.value} value={font.value}>
                        <span style={{ fontFamily: font.value }}>{font.label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Opacity */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm">Background Opacity</Label>
                  <span className="text-sm text-muted-foreground">{settings.opacity}%</span>
                </div>
                <Slider
                  value={[settings.opacity]}
                  onValueChange={([value]) => updateSetting("opacity", value)}
                  min={50}
                  max={100}
                  step={5}
                  className="w-full"
                />
              </div>

              {/* Ligatures */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm">Font Ligatures</Label>
                  <p className="text-xs text-muted-foreground">
                    Enable ligatures like =&gt; and !=
                  </p>
                </div>
                <Switch
                  checked={settings.ligatures}
                  onCheckedChange={(checked) => updateSetting("ligatures", checked)}
                />
              </div>
            </TabsContent>

            <TabsContent value="editor" className="space-y-6 mt-0">
              {/* Cursor Style */}
              <div className="space-y-3">
                <Label className="text-sm">Cursor Style</Label>
                <div className="grid grid-cols-3 gap-2">
                  {(["block", "underline", "bar"] as const).map((style) => (
                    <button
                      key={style}
                      onClick={() => updateSetting("cursorStyle", style)}
                      className={`
                        p-3 rounded-lg border text-center transition-all
                        ${settings.cursorStyle === style
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border bg-secondary hover:bg-secondary/80 text-muted-foreground"
                        }
                      `}
                    >
                      <div className="h-6 flex items-end justify-center mb-2 font-mono">
                        {style === "block" && (
                          <div className="w-3 h-5 bg-primary" />
                        )}
                        {style === "underline" && (
                          <div className="w-3 h-0.5 bg-primary" />
                        )}
                        {style === "bar" && (
                          <div className="w-0.5 h-5 bg-primary" />
                        )}
                      </div>
                      <span className="text-xs capitalize">{style}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Cursor Blink */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm">Cursor Blink</Label>
                  <p className="text-xs text-muted-foreground">
                    Animate cursor blinking
                  </p>
                </div>
                <Switch
                  checked={settings.cursorBlink}
                  onCheckedChange={(checked) => updateSetting("cursorBlink", checked)}
                />
              </div>

              {/* Scrollback */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm">Scrollback Lines</Label>
                  <span className="text-sm text-muted-foreground">{settings.scrollback.toLocaleString()}</span>
                </div>
                <Slider
                  value={[settings.scrollback]}
                  onValueChange={([value]) => updateSetting("scrollback", value)}
                  min={1000}
                  max={100000}
                  step={1000}
                  className="w-full"
                />
              </div>

              {/* Word Wrap */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm">Word Wrap</Label>
                  <p className="text-xs text-muted-foreground">
                    Wrap long lines to fit terminal width
                  </p>
                </div>
                <Switch
                  checked={settings.wordWrap}
                  onCheckedChange={(checked) => updateSetting("wordWrap", checked)}
                />
              </div>
            </TabsContent>

            <TabsContent value="behavior" className="space-y-6 mt-0">
              {/* Copy on Select */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm">Copy on Select</Label>
                  <p className="text-xs text-muted-foreground">
                    Automatically copy selected text to clipboard
                  </p>
                </div>
                <Switch
                  checked={settings.copyOnSelect}
                  onCheckedChange={(checked) => updateSetting("copyOnSelect", checked)}
                />
              </div>

              {/* Bell Sound */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm">Bell Sound</Label>
                  <p className="text-xs text-muted-foreground">
                    Play sound for terminal bell character
                  </p>
                </div>
                <Switch
                  checked={settings.bellSound}
                  onCheckedChange={(checked) => updateSetting("bellSound", checked)}
                />
              </div>

              {/* Keyboard shortcuts info */}
              <div className="p-4 rounded-lg bg-secondary border border-border">
                <div className="flex items-center gap-2 mb-3">
                  <Keyboard className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium">Keyboard Shortcuts</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Copy</span>
                    <kbd className="px-2 py-0.5 rounded bg-background">⌘ + C</kbd>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Paste</span>
                    <kbd className="px-2 py-0.5 rounded bg-background">⌘ + V</kbd>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">New Tab</span>
                    <kbd className="px-2 py-0.5 rounded bg-background">⌘ + T</kbd>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Close Tab</span>
                    <kbd className="px-2 py-0.5 rounded bg-background">⌘ + W</kbd>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Search</span>
                    <kbd className="px-2 py-0.5 rounded bg-background">⌘ + F</kbd>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Split Horizontal</span>
                    <kbd className="px-2 py-0.5 rounded bg-background">⌘ + D</kbd>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Split Vertical</span>
                    <kbd className="px-2 py-0.5 rounded bg-background">⌘ + ⇧ + D</kbd>
                  </div>
                </div>
              </div>
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export type { TerminalSettingsData };
