import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Terminal from "./pages/Terminal";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

// Debug: Check Tauri environment immediately on load
console.log('[App] Component loading');
console.log('[App] window.__TAURI__ exists:', typeof window !== "undefined" && "__TAURI__" in window);
if (typeof window !== "undefined" && window.__TAURI__) {
  console.log('[App] __TAURI__ object:', window.__TAURI__);
  console.log('[App] __TAURI__.core:', window.__TAURI__.core);
  console.log('[App] __TAURI__.event:', window.__TAURI__.event);
}

// Test @tauri-apps/api import
import("@tauri-apps/api").then(tauri => {
  console.log('[App] Successfully imported @tauri-apps/api');
  console.log('[App] Available exports:', Object.keys(tauri));
  console.log('[App] tauri.invoke:', tauri.invoke);
}).catch(err => {
  console.error('[App] Failed to import @tauri-apps/api:', err);
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/terminal" element={<Terminal />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
