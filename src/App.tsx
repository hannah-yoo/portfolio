import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, useNavigationType, Navigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { RouteNavigationTypeContext } from "@/components/animations/routeNavigationType";
import { ThemeProvider } from "next-themes";
import { SkipToContent } from "@/components/accessibility/SkipToContent";
import { PortfolioHeader } from "@/components/navigation/PortfolioChrome";
import Index from "./pages/Index";
import Collection from "./pages/Collection";
import ProjectDetail from "./pages/ProjectDetail";
import { Contact } from "./pages/Contact";
import NotFound from "./pages/NotFound";
import { LanguageProvider } from "@/i18n/LanguageContext";

const queryClient = new QueryClient();

/**
 * Old project slugs that should keep working after a title change.
 * CVs and cover letters already sent out link to the previous English title
 * slug, so those URLs redirect to the current one.
 */
const legacyProjectSlugRedirects: Record<string, string> = {
  "wardrobes-spaces-documents": "wardrobes-yards-records",
  "birthday-cafe-pop-up": "o-si-bana-artist-pop-up-cafe",
};

/**
 * AnimatedRoutes Component
 * 
 * Handles route animations using AnimatePresence from framer-motion.
 * Each route change triggers smooth fade and slide transitions.
 */
function AnimatedRoutes() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const portfolioRoutes = new Set([
    "/",
    "/about",
    "/cv",
    "/design",
    "/fine-arts",
    "/photography-video",
    "/articles",
  ]);
  const showPortfolioHeader =
    portfolioRoutes.has(location.pathname) ||
    location.pathname.startsWith("/projects/") ||
    location.pathname.startsWith("/tags/");

  return (
    <>
      {showPortfolioHeader && <PortfolioHeader />}
      <RouteNavigationTypeContext.Provider value={navigationType}>
        <AnimatePresence mode="wait" initial={false}>
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<Index />} />
            <Route path="/about" element={<Index />} />
            <Route path="/cv" element={<Index />} />
            <Route path="/design" element={<Collection kind="design" />} />
            <Route path="/fine-arts" element={<Collection kind="fine-arts" />} />
            <Route path="/photography-video" element={<Collection kind="photography-video" />} />
            <Route path="/tags/:tag" element={<Collection />} />
            <Route path="/articles" element={<Navigate to="/fine-arts" replace />} />
            <Route path="/contact" element={<Contact />} />
            {Object.entries(legacyProjectSlugRedirects).map(([legacySlug, currentSlug]) => (
              <Route
                key={legacySlug}
                path={`/projects/${legacySlug}`}
                element={
                  <Navigate
                    to={{
                      pathname: `/projects/${currentSlug}`,
                      search: location.search,
                      hash: location.hash,
                    }}
                    replace
                  />
                }
              />
            ))}
            <Route path="/projects/:slug" element={<ProjectDetail />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AnimatePresence>
      </RouteNavigationTypeContext.Provider>
    </>
  );
}

const rawBase = import.meta.env.BASE_URL || "/";
const routerBasename = rawBase.endsWith("/") && rawBase.length > 1 ? rawBase.slice(0, -1) : rawBase;

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <LanguageProvider>
          <BrowserRouter basename={routerBasename === "/" ? undefined : routerBasename}>
            <SkipToContent />
            <AnimatedRoutes />
          </BrowserRouter>
        </LanguageProvider>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
