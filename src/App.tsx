import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import GoogleCallback from "./pages/GoogleCallback";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

// Get basename from window.location.pathname for Home Assistant Ingress support
// If running under /api/hassio_ingress/TOKEN/, use that as basename
const getBasename = () => {
  const pathname = window.location.pathname;
  // Match ingress pattern: /api/hassio_ingress/TOKEN/
  const ingressMatch = pathname.match(/^\/api\/hassio_ingress\/[^\/]+\//);
  if (ingressMatch) {
    return ingressMatch[0].slice(0, -1); // Remove trailing slash
  }
  // Default to root
  return "/";
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter basename={getBasename()}>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth/google/callback" element={<GoogleCallback />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
