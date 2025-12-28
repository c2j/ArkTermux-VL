/**
 * XTerm Terminal Component
 * Real terminal emulator using xterm.js with full ANSI support
 */

import React, { useEffect, useRef, useCallback, useImperativeHandle, forwardRef } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import { SearchAddon } from "@xterm/addon-search";
import "@xterm/xterm/css/xterm.css";
import { TerminalTheme } from "./terminalThemes";
import { cn } from "@/lib/utils";

// ============ Types ============

export interface XTermRef {
  /** Write data to terminal */
  write: (data: string) => void;
  /** Write line to terminal */
  writeln: (data: string) => void;
  /** Clear the terminal */
  clear: () => void;
  /** Focus the terminal */
  focus: () => void;
  /** Fit terminal to container */
  fit: () => void;
  /** Get terminal instance */
  getTerminal: () => Terminal | null;
  /** Search in terminal */
  search: (query: string) => boolean;
  /** Search next match */
  searchNext: (query: string) => boolean;
  /** Search previous match */
  searchPrevious: (query: string) => boolean;
}

export interface XTermProps {
  /** Custom class name */
  className?: string;
  /** Terminal theme */
  theme?: TerminalTheme;
  /** Font size in pixels */
  fontSize?: number;
  /** Font family */
  fontFamily?: string;
  /** Cursor style */
  cursorStyle?: "block" | "underline" | "bar";
  /** Cursor blink */
  cursorBlink?: boolean;
  /** Scrollback lines */
  scrollback?: number;
  /** Called when user inputs data */
  onData?: (data: string) => void;
  /** Called when terminal is ready */
  onReady?: (terminal: Terminal) => void;
  /** Called when terminal is resized */
  onResize?: (cols: number, rows: number) => void;
  /** Called when a link is clicked */
  onLinkClick?: (url: string) => void;
  /** Whether terminal is focused */
  isFocused?: boolean;
  /** Read-only mode */
  readOnly?: boolean;
}

// ============ Component ============

export const XTerminal = forwardRef<XTermRef, XTermProps>(
  (
    {
      className,
      theme,
      fontSize = 14,
      fontFamily = "JetBrains Mono, Menlo, Monaco, monospace",
      cursorStyle = "block",
      cursorBlink = true,
      scrollback = 10000,
      onData,
      onReady,
      onResize,
      onLinkClick,
      isFocused = false,
      readOnly = false,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const terminalRef = useRef<Terminal | null>(null);
    const fitAddonRef = useRef<FitAddon | null>(null);
    const searchAddonRef = useRef<SearchAddon | null>(null);
    const dataDisposableRef = useRef<{ dispose: () => void } | null>(null);

    // Convert theme to xterm.js ITheme
    const getXTermTheme = useCallback(() => {
      if (!theme) {
        return {
          background: "#0d1117",
          foreground: "#e6edf3",
          cursor: "#58a6ff",
          cursorAccent: "#0d1117",
          selectionBackground: "#264f78",
          black: "#0d1117",
          red: "#ff7b72",
          green: "#7ee787",
          yellow: "#ffa657",
          blue: "#79c0ff",
          magenta: "#d2a8ff",
          cyan: "#a5d6ff",
          white: "#e6edf3",
          brightBlack: "#484f58",
          brightRed: "#ffa198",
          brightGreen: "#aff5b4",
          brightYellow: "#ffdf5d",
          brightBlue: "#a5d6ff",
          brightMagenta: "#d2a8ff",
          brightCyan: "#56d4dd",
          brightWhite: "#ffffff",
        };
      }

      return {
        background: theme.background,
        foreground: theme.foreground,
        cursor: theme.cursor,
        cursorAccent: theme.background,
        selectionBackground: `${theme.cyan}40`,
        black: theme.black,
        red: theme.red,
        green: theme.green,
        yellow: theme.yellow,
        blue: theme.blue,
        magenta: theme.magenta,
        cyan: theme.cyan,
        white: theme.white,
        brightBlack: theme.brightBlack,
        brightRed: theme.brightRed,
        brightGreen: theme.brightGreen,
        brightYellow: theme.brightYellow,
        brightBlue: theme.brightBlue,
        brightMagenta: theme.brightMagenta,
        brightCyan: theme.brightCyan,
        brightWhite: theme.brightWhite,
      };
    }, [theme]);

    // Initialize terminal
    useEffect(() => {
      if (!containerRef.current) return;

      // Create terminal instance
      const terminal = new Terminal({
        theme: getXTermTheme(),
        fontSize,
        fontFamily,
        cursorStyle,
        cursorBlink,
        scrollback,
        allowProposedApi: true,
        convertEol: true,
        disableStdin: readOnly,
      });

      // Create and load addons
      const fitAddon = new FitAddon();
      const searchAddon = new SearchAddon();
      const webLinksAddon = new WebLinksAddon((event, url) => {
        event.preventDefault();
        if (onLinkClick) {
          onLinkClick(url);
        } else {
          window.open(url, "_blank");
        }
      });

      terminal.loadAddon(fitAddon);
      terminal.loadAddon(searchAddon);
      terminal.loadAddon(webLinksAddon);

      // Open terminal in container
      console.log("[XTerminal] Opening terminal in container:", containerRef.current);
      terminal.open(containerRef.current);
      console.log("[XTerminal] Terminal opened successfully");

      // Fit to container
      setTimeout(() => {
        console.log("[XTerminal] Fitting terminal to container");
        fitAddon.fit();
        console.log("[XTerminal] Terminal fit completed");
      }, 0);

      // Store refs
      terminalRef.current = terminal;
      fitAddonRef.current = fitAddon;
      searchAddonRef.current = searchAddon;

      // Setup event handlers
      // NOTE: onData is bound in a separate effect so it stays in sync with latest callbacks.

      terminal.onResize(({ cols, rows }) => {
        onResize?.(cols, rows);
      });

      // Notify ready
      onReady?.(terminal);
      
      // Test keyboard events
      setTimeout(() => {
        console.log("[XTerminal] Adding keyboard event test");
        const keyboardTest = (e: KeyboardEvent) => {
          console.log("[XTerminal] Keyboard event captured:", e.key, e.type);
        };
        window.addEventListener("keydown", keyboardTest);
        console.log("[XTerminal] Keyboard test listener added");
      }, 1000);

      // Setup resize handling with font optimization
      const handleResize = () => {
        if (fitAddonRef.current) {
          fitAddonRef.current.fit();
          // Force font re-render after resize to fix spacing issues
          if (terminalRef.current) {
            terminalRef.current.refresh(0, terminalRef.current.rows - 1);
          }
        }
      };

      // Multiple resize strategies
      window.addEventListener("resize", handleResize);
      
      // Observe container size changes for font optimization
      const resizeObserver = new ResizeObserver(() => {
        handleResize();
      });
      
      if (containerRef.current) {
        resizeObserver.observe(containerRef.current);
      }

      // Write welcome message for demo
      terminal.writeln("\x1b[1;36m╔══════════════════════════════════════════╗\x1b[0m");
      terminal.writeln("\x1b[1;36m║\x1b[0m  \x1b[1;32mArkTermux\x1b[0m - Terminal Emulator          \x1b[1;36m║\x1b[0m");
      terminal.writeln("\x1b[1;36m╚══════════════════════════════════════════╝\x1b[0m");
      terminal.writeln("");
      terminal.writeln("\x1b[33mWelcome to ArkTermux!\x1b[0m");
      terminal.writeln("Type \x1b[1;32mhelp\x1b[0m for available commands.");
      terminal.writeln("");

      return () => {
        // Cleanup
        terminal.dispose();
        terminalRef.current = null;
        fitAddonRef.current = null;
        searchAddonRef.current = null;
      };
    }, [readOnly, onReady, onResize, onLinkClick, scrollback, cursorStyle, cursorBlink, fontSize, fontFamily, getXTermTheme]); // Include readOnly as it affects terminal creation

    // Update font size with forced re-render
    useEffect(() => {
      if (terminalRef.current) {
        terminalRef.current.options.fontSize = fontSize;
        // Force re-render to fix font spacing issues
        terminalRef.current.refresh(0, terminalRef.current.rows - 1);
        fitAddonRef.current?.fit();
      }
    }, [fontSize]);

    // Update font family with forced re-render
    useEffect(() => {
      if (terminalRef.current) {
        terminalRef.current.options.fontFamily = fontFamily;
        // Force re-render to fix font spacing issues
        terminalRef.current.refresh(0, terminalRef.current.rows - 1);
        fitAddonRef.current?.fit();
      }
    }, [fontFamily]);

    // Handle onData changes - separate effect to stay in sync with latest callback
    useEffect(() => {
      console.log("[XTerminal] onData effect triggered:", { hasTerminal: !!terminalRef.current, hasOnData: !!onData, readOnly });
      
      if (!terminalRef.current || !onData || readOnly) {
        console.log("[XTerminal] Skipping onData registration - missing terminal, onData, or readOnly mode");
        // Clean up existing data handler
        if (dataDisposableRef.current) {
          dataDisposableRef.current.dispose();
          dataDisposableRef.current = null;
        }
        return;
      }

      console.log("[XTerminal] Registering onData handler with terminal");
      console.log("[XTerminal] Terminal details:", {
        hasTerminal: !!terminalRef.current,
        terminalType: typeof terminalRef.current,
        hasOnData: !!onData,
        readOnly: readOnly,
        terminalElement: containerRef.current,
      });
      
      // Register new data handler
      const disposable = terminalRef.current.onData((data) => {
        console.log("[XTerminal] onData received:", JSON.stringify(data));
        onData(data);
      });
      dataDisposableRef.current = disposable;
      console.log("[XTerminal] onData handler registered successfully");
      
      // Test terminal functionality
      setTimeout(() => {
        console.log("[XTerminal] Testing terminal functionality");
        if (terminalRef.current) {
          terminalRef.current.focus();
          terminalRef.current.write("\r\n[TEST] Terminal is working!\r\n");
          console.log("[XTerminal] Test completed - focus and write attempted");
        } else {
          console.error("[XTerminal] Terminal reference lost!");
        }
      }, 2000);
      
      // Also try to force focus and test
      setTimeout(() => {
        console.log("[XTerminal] Attempting to force focus");
        terminalRef.current?.focus();
        console.log("[XTerminal] Focus attempt completed");
        
        // Test if we can write to terminal
        setTimeout(() => {
          console.log("[XTerminal] Testing terminal write");
          terminalRef.current?.write("TEST INPUT\r\n");
          console.log("[XTerminal] Write test completed");
        }, 1000);
      }, 1000);
      
      // Also try to force focus and test
      setTimeout(() => {
        console.log("[XTerminal] Attempting to force focus");
        terminalRef.current?.focus();
        console.log("[XTerminal] Focus attempt completed");
        
        // Test if we can write to terminal
        setTimeout(() => {
          console.log("[XTerminal] Testing terminal write");
          terminalRef.current?.write("TEST INPUT\r\n");
          console.log("[XTerminal] Write test completed");
        }, 1000);
      }, 1000);
      
      // Also try to force focus and test
      setTimeout(() => {
        console.log("[XTerminal] Attempting to force focus");
        terminalRef.current?.focus();
        console.log("[XTerminal] Focus attempt completed");
      }, 1000);

      return () => {
        console.log("[XTerminal] Cleaning up onData handler");
        if (dataDisposableRef.current) {
          dataDisposableRef.current.dispose();
          dataDisposableRef.current = null;
        }
      };
    }, [onData, readOnly]);

    useImperativeHandle(ref, () => ({
      write: (data: string) => {
        terminalRef.current?.write(data);
      },
      writeln: (data: string) => {
        terminalRef.current?.writeln(data);
      },
      clear: () => {
        terminalRef.current?.clear();
      },
      focus: () => {
        terminalRef.current?.focus();
      },
      fit: () => {
        fitAddonRef.current?.fit();
      },
      getTerminal: () => terminalRef.current,
      search: (query: string) => {
        return searchAddonRef.current?.findNext(query) ?? false;
      },
      searchNext: (query: string) => {
        return searchAddonRef.current?.findNext(query) ?? false;
      },
      searchPrevious: (query: string) => {
        return searchAddonRef.current?.findPrevious(query) ?? false;
      },
    }));

    return (
      <div
        ref={containerRef}
        className={cn(
          "w-full h-full overflow-hidden",
          isFocused && "ring-1 ring-primary/30",
          className
        )}
        style={{
          backgroundColor: theme?.background || "#0d1117",
        }}
        onClick={() => {
          console.log("[XTerminal] Container clicked, attempting to focus terminal");
          terminalRef.current?.focus();
        }}
      />
    );
  }
);

XTerminal.displayName = "XTerminal";
