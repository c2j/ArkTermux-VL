/**
 * XTerm Pane Component - Connected to real PTY backend
 */

import React, {
  useRef,
  useCallback,
  useState,
  forwardRef,
  useImperativeHandle,
  useEffect,
} from "react";
import { XTerminal, XTermRef } from "./XTerminal";
import { TerminalTheme } from "./terminalThemes";
import { useTerminal } from "@/contexts/TerminalContext";

export interface XTermPaneRef {
  executeCommand: (command: string) => void;
  focus: () => void;
}

interface XTermPaneProps {
  id: string;
  sessionId?: string;
  paneId?: string;
  theme?: TerminalTheme;
  isActive?: boolean;
  onFocus?: () => void;
  fontSize?: number;
  fontFamily?: string;
  cursorStyle?: "block" | "underline" | "bar";
  cursorBlink?: boolean;
}

export const XTermPane = forwardRef<XTermPaneRef, XTermPaneProps>(
  (
    {
      id,
      sessionId,
      paneId,
      theme,
      isActive = false,
      onFocus,
      fontSize = 14,
      fontFamily = "JetBrains Mono, Menlo, Monaco, monospace",
      cursorStyle = "block",
      cursorBlink = true,
    },
    ref,
  ) => {
    const termRef = useRef<XTermRef>(null);
    const [initialized, setInitialized] = useState(false);

    // Get terminal service - for sending input to backend
    const { isBackendAvailable } = useTerminal();

    // Initialize PTY connection
    useEffect(() => {
      if (!sessionId || !paneId || !isBackendAvailable) {
        console.log(
          `[XTermPane ${id}] Backend not available or missing session/pane ID, using mock mode`,
        );
        return;
      }

      console.log(
        `[XTermPane ${id}] Connecting to PTY: session=${sessionId}, pane=${paneId}`,
      );
      setInitialized(true);

      // Set up PTY output listener
      let unlisten: (() => void) | null = null;

      const setupOutputListener = async () => {
        try {
          const tauriEvent = await import("@tauri-apps/api/event");

          // Listen for PTY output events from this specific pane
          unlisten = await tauriEvent.listen(
            "terminal:output",
            (event: any) => {
              const payload = event.payload as {
                sessionId: string;
                paneId: string;
                data: string;
              };

              // Only process output for this pane
              if (
                payload.sessionId === sessionId &&
                payload.paneId === paneId
              ) {
                console.log(
                  `[XTermPane ${id}] Received PTY output:`,
                  JSON.stringify(payload.data),
                );
                if (termRef.current) {
                  termRef.current.write(payload.data);
                }
              }
            },
          );

          console.log(`[XTermPane ${id}] PTY output listener registered`);
        } catch (error) {
          console.error(
            `[XTermPane ${id}] Failed to setup output listener:`,
            error,
          );
        }
      };

      setupOutputListener();

      return () => {
        console.log(`[XTermPane ${id}] Disconnecting from PTY`);
        unlisten?.();
      };
    }, [sessionId, paneId, isBackendAvailable, id]);

    // Handle user input - send to backend PTY
    const handleData = useCallback(
      async (data: string) => {
        console.log(
          `[XTermPane ${id}] handleData called:`,
          JSON.stringify(data),
        );
        console.log(`[XTermPane ${id}] sessionId:`, sessionId);
        console.log(`[XTermPane ${id}] paneId:`, paneId);
        console.log(
          `[XTermPane ${id}] isBackendAvailable:`,
          isBackendAvailable,
        );
        console.log(`[XTermPane ${id}] initialized:`, initialized);
        
        // Debug: Check if terminal is focused and active
        console.log(`[XTermPane ${id}] isActive:`, isActive);
        console.log(`[XTermPane ${id}] terminal exists:`, !!termRef.current);

        if (!sessionId || !paneId || !isBackendAvailable) {
          console.log(`[XTermPane ${id}] Using mock mode - missing:`, {
            sessionId: !sessionId,
            paneId: !paneId,
            isBackendAvailable: !isBackendAvailable,
          });
          // Mock mode - echo input locally
          if (termRef.current) {
            termRef.current.write(data);
          }
          return;
        }

        // Real PTY mode - send input to backend
        console.log(
          `[XTermPane ${id}] Sending input to backend:`,
          JSON.stringify(data),
        );

        // For debugging: also echo locally to verify input is working
        if (termRef.current) {
          console.log(`[XTermPane ${id}] Local echo for debugging:`, JSON.stringify(data));
          termRef.current.write(data);
        }

        try {
          // Import invoke dynamically
          const tauri = await import("@tauri-apps/api");
          await tauri.invoke("send_input", {
            sessionId,
            paneId,
            input: data,
          });
          console.log(`[XTermPane ${id}] Input sent successfully`);
        } catch (error) {
          console.error(`[XTermPane ${id}] Failed to send input:`, error);
        }
      },
      [sessionId, paneId, isBackendAvailable, id, initialized],
    );

    useImperativeHandle(
      ref,
      () => ({
        executeCommand: async (command: string) => {
          const term = termRef.current;
          if (!term) return;

          // Write command to terminal
          term.write(command);
          term.writeln("");

          // If connected to backend, send the command
          if (sessionId && paneId && isBackendAvailable) {
            try {
              const tauri = await import("@tauri-apps/api");
              await tauri.invoke("send_input", {
                sessionId,
                paneId,
                input: command + "\r",
              });
            } catch (error) {
              console.error(`[XTermPane ${id}] Failed to send command:`, error);
              term.writeln(
                `\x1b[31mError: Failed to send command to backend\x1b[0m`,
              );
              term.write("$ ");
            }
          } else {
            // Mock mode - show placeholder
            setTimeout(() => {
              term.writeln(`\x1b[33mMock mode: '${command}'\x1b[0m`);
              term.write("$ ");
            }, 100);
          }
        },
        focus: () => {
          termRef.current?.focus();
        },
      }),
      [sessionId, paneId, isBackendAvailable, id],
    );

    return (
      <div className="h-full w-full" onClick={onFocus}>
        <XTerminal
          ref={termRef}
          theme={theme}
          fontSize={fontSize}
          fontFamily={fontFamily}
          cursorStyle={cursorStyle}
          cursorBlink={cursorBlink}
          onData={handleData}
          isFocused={isActive}
          onReady={(terminal) => {
            console.log(`[XTermPane ${id}] Terminal ready`);
            if (initialized && isBackendAvailable) {
              terminal.writeln(
                "\x1b[1;32m✓ Connected to real PTY backend\x1b[0m",
              );
              terminal.writeln(
                `Session: \x1b[1;36m${sessionId?.slice(0, 8)}...\x1b[0m`,
              );
              terminal.writeln(
                `Pane: \x1b[1;36m${paneId?.slice(0, 8)}...\x1b[0m`,
              );
              terminal.writeln("");
              terminal.writeln(
                "Connected to bash shell. You can now run commands.",
              );
              terminal.writeln("");
              terminal.write("$ ");
            }
          }}
        />
      </div>
    );
  },
);

XTermPane.displayName = "XTermPane";
