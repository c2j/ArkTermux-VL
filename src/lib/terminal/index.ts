/**
 * Terminal Library - Main exports
 */

// Types
export * from "./types";

// Service interface
export type { ITerminalService, CommandCallback, SessionEventCallback } from "./terminal-service";

// Mock implementation
export { MockTerminalService, createMockTerminalService } from "./mock-terminal-service";

// Tauri implementation
export { TauriTerminalService, createTauriTerminalService } from "./tauri-terminal-service";

// Mock data (for testing/demo)
export {
  MOCK_SESSIONS,
  MOCK_PURE_BLOCKS,
  MOCK_DEBUG_BLOCKS,
  MOCK_WORKFLOW_PANES,
  MOCK_TABS,
  MOCK_GIT_STATUS,
  getMockCommandResponse,
} from "./mock-data";

// Import factory functions at module level
import { createTauriTerminalService as _createTauriTerminalService } from "./tauri-terminal-service";
import { createMockTerminalService as _createMockTerminalService } from "./mock-terminal-service";

/**
 * Create the appropriate terminal service based on environment
 * - Returns TauriTerminalService if running in Tauri
 * - Returns MockTerminalService otherwise (web demo)
 */
export function createTerminalService(): import("./terminal-service").ITerminalService {
  // Check if running in Tauri environment
  const isTauri = typeof window !== "undefined" && "__TAURI__" in window;

  console.log("[createTerminalService] window exists:", typeof window !== "undefined");
  console.log("[createTerminalService] __TAURI__ in window:", "__TAURI__" in (window || {}));
  console.log("[createTerminalService] isTauri:", isTauri);

  if (isTauri) {
    console.log("[createTerminalService] Creating TauriTerminalService");
    return _createTauriTerminalService();
  }

  console.log("[createTerminalService] Creating MockTerminalService (DEBUG: This might be wrong!)");
  return _createMockTerminalService();
}
