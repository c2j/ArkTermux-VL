import { useState, useMemo, useEffect, useRef } from "react";
import { Search, X, ChevronUp, ChevronDown, Terminal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface HistoryItem {
  command: string;
  output: string[];
  timestamp?: string;
}

interface TerminalSearchBarProps {
  open: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onSelectCommand?: (command: string) => void;
}

export const TerminalSearchBar = ({
  open,
  onClose,
  history,
  onSelectCommand,
}: TerminalSearchBarProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchType, setSearchType] = useState<"command" | "output">("command");
  const [currentMatch, setCurrentMatch] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!open) return;
      
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "Enter" && searchResults.length > 0) {
        onSelectCommand?.(searchResults[currentMatch].item.command);
        onClose();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setCurrentMatch((prev) => (prev > 0 ? prev - 1 : searchResults.length - 1));
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setCurrentMatch((prev) => (prev < searchResults.length - 1 ? prev + 1 : 0));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, currentMatch, onClose, onSelectCommand]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];

    const query = searchQuery.toLowerCase();
    const results: { item: HistoryItem; matchType: "command" | "output"; matchLine?: string }[] = [];

    history.forEach((item) => {
      if (item.command.toLowerCase().includes(query)) {
        results.push({ item, matchType: "command" });
      }
      if (searchType === "output") {
        item.output.forEach((line) => {
          if (line.toLowerCase().includes(query)) {
            results.push({ item, matchType: "output", matchLine: line });
          }
        });
      }
    });

    return results;
  }, [searchQuery, history, searchType]);

  useEffect(() => {
    setCurrentMatch(0);
    setShowResults(searchQuery.length > 0);
  }, [searchQuery]);

  const highlightMatch = (text: string, query: string) => {
    if (!query.trim()) return text;
    const parts = text.split(new RegExp(`(${query})`, "gi"));
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <span key={i} className="bg-primary/40 text-primary-foreground rounded px-0.5">
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="overflow-hidden border-b border-border bg-card/95 backdrop-blur-sm"
        >
          <div className="p-2 flex items-center gap-2">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input
                ref={inputRef}
                placeholder="Search history..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-7 pl-8 pr-8 text-xs bg-background/80 border-border focus-visible:ring-1 focus-visible:ring-primary"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Search Type Toggle */}
            <div className="flex rounded-md border border-border overflow-hidden">
              <button
                onClick={() => setSearchType("command")}
                className={cn(
                  "px-2 py-1 text-[10px] font-medium transition-colors",
                  searchType === "command"
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >
                CMD
              </button>
              <button
                onClick={() => setSearchType("output")}
                className={cn(
                  "px-2 py-1 text-[10px] font-medium transition-colors border-l border-border",
                  searchType === "output"
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:text-foreground"
                )}
              >
                ALL
              </button>
            </div>

            {/* Navigation */}
            {searchResults.length > 0 && (
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-muted-foreground min-w-[45px] text-center">
                  {currentMatch + 1}/{searchResults.length}
                </span>
                <button
                  onClick={() => setCurrentMatch((prev) => (prev > 0 ? prev - 1 : searchResults.length - 1))}
                  className="w-5 h-5 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setCurrentMatch((prev) => (prev < searchResults.length - 1 ? prev + 1 : 0))}
                  className="w-5 h-5 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Close */}
            <button
              onClick={onClose}
              className="w-5 h-5 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Results Dropdown */}
          <AnimatePresence>
            {showResults && searchResults.length > 0 && (
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: "auto" }}
                exit={{ height: 0 }}
                className="overflow-hidden border-t border-border"
              >
                <div className="max-h-40 overflow-y-auto">
                  {searchResults.map((result, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        onSelectCommand?.(result.item.command);
                        onClose();
                      }}
                      className={cn(
                        "px-3 py-1.5 flex items-center gap-2 cursor-pointer text-xs font-mono transition-colors",
                        idx === currentMatch
                          ? "bg-primary/20 text-foreground"
                          : "hover:bg-secondary/50 text-muted-foreground"
                      )}
                    >
                      <Terminal className="w-3 h-3 shrink-0 text-primary" />
                      <span className="truncate">
                        {highlightMatch(result.item.command, searchQuery)}
                      </span>
                      {result.matchType === "output" && result.matchLine && (
                        <span className="text-[10px] text-muted-foreground truncate ml-2 opacity-60">
                          → {highlightMatch(result.matchLine, searchQuery)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
