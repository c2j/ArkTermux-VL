import { TerminalApp } from "@/components/terminal/TerminalApp";
import { TerminalProvider } from "@/contexts/TerminalContext";

const Terminal = () => {
  return (
    <TerminalProvider>
      <TerminalApp />
    </TerminalProvider>
  );
};

export default Terminal;
