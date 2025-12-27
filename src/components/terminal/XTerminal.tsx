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
      terminal.open(containerRef.current);

      // Fit to container
      setTimeout(() => {
        fitAddon.fit();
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

      // Write welcome message for demo
      terminal.writeln("\x1b[1;36m╔══════════════════════════════════════════╗\x1b[0m");
      terminal.writeln("\x1b[1;36m║\x1b[0m  \x1b[1;32mArkTermux\x1b[0m - Terminal Emulator          \x1b[1;36m║\x1b[0m");
      terminal.writeln("\x1b[1;36m╚══════════════════════════════════════════╝\x1b[0m");
      terminal.writeln("");
      terminal.writeln("\x1b[33mWelcome to ArkTermux!\x1b[0m");
      terminal.writeln("Type \x1b[1;32mhelp\x1b[0m for available commands.");
      terminal.writeln("");
      terminal.write("\x1b[1;34m~/arktermux\x1b[0m $ ");

      // Cleanup
      return () => {
        dataDisposableRef.current?.dispose();
        dataDisposableRef.current = null;
        terminal.dispose();
        terminalRef.current = null;
        fitAddonRef.current = null;
        searchAddonRef.current = null;
      };
    }, []); // Only run once on mount

    // Bind/unbind onData when callback changes (important for backspace/history state)
    useEffect(() => {
      const terminal = terminalRef.current;
      if (!terminal) return;

      dataDisposableRef.current?.dispose();
      dataDisposableRef.current = null;

      if (onData && !readOnly) {
        dataDisposableRef.current = terminal.onData(onData);
      }

      return () => {
        dataDisposableRef.current?.dispose();
        dataDisposableRef.current = null;
      };
    }, [onData, readOnly]);

    // Update theme when it changes
    useEffect(() => {
      if (terminalRef.current && theme) {
        terminalRef.current.options.theme = getXTermTheme();
      }
    }, [theme, getXTermTheme]);

    // Update font size
    useEffect(() => {
      if (terminalRef.current) {
        terminalRef.current.options.fontSize = fontSize;
        fitAddonRef.current?.fit();
      }
    }, [fontSize]);

    // Update font family
    useEffect(() => {
      if (terminalRef.current) {
        terminalRef.current.options.fontFamily = fontFamily;
        fitAddonRef.current?.fit();
      }
    }, [fontFamily]);

    // Update cursor style
    useEffect(() => {
      if (terminalRef.current) {
        terminalRef.current.options.cursorStyle = cursorStyle;
        terminalRef.current.options.cursorBlink = cursorBlink;
      }
    }, [cursorStyle, cursorBlink]);

    // Handle focus
    useEffect(() => {
      if (terminalRef.current && isFocused) {
        terminalRef.current.focus();
      }
    }, [isFocused]);

    // Handle resize
    useEffect(() => {
      const handleResize = () => {
        if (fitAddonRef.current) {
          fitAddonRef.current.fit();
        }
      };

      window.addEventListener("resize", handleResize);
      
      // Also observe container size changes
      const resizeObserver = new ResizeObserver(handleResize);
      if (containerRef.current) {
        resizeObserver.observe(containerRef.current);
      }

      return () => {
        window.removeEventListener("resize", handleResize);
        resizeObserver.disconnect();
      };
    }, []);

    // Expose methods via ref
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
        onClick={() => terminalRef.current?.focus()}
      />
    );
  }
);

XTerminal.displayName = "XTerminal";
