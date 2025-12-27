import { createContext, useContext, useState, ReactNode } from "react";
import { TerminalTheme, getThemeById, terminalThemes } from "./terminalThemes";

interface TerminalThemeContextType {
  theme: TerminalTheme;
  setTheme: (theme: TerminalTheme) => void;
  setThemeById: (id: string) => void;
}

const TerminalThemeContext = createContext<TerminalThemeContextType | undefined>(undefined);

export const TerminalThemeProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<TerminalTheme>(terminalThemes[0]);

  const setThemeById = (id: string) => {
    setTheme(getThemeById(id));
  };

  return (
    <TerminalThemeContext.Provider value={{ theme, setTheme, setThemeById }}>
      {children}
    </TerminalThemeContext.Provider>
  );
};

export const useTerminalTheme = () => {
  const context = useContext(TerminalThemeContext);
  if (!context) {
    throw new Error("useTerminalTheme must be used within a TerminalThemeProvider");
  }
  return context;
};
