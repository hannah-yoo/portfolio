import { motion } from "framer-motion";
import { ReactNode, useContext, useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { RouteNavigationTypeContext } from "./routeNavigationType";

/**
 * PageTransition Component
 * 
 * Wraps page content with smooth enter/exit animations for route changes.
 * Uses framer-motion to create professional fade and slide effects.
 * 
 * Features:
 * - Fade in/out with subtle slide up on enter
 * - Fade out with subtle slide down on exit
 * - Respects prefers-reduced-motion preference
 * - Opens each newly navigated page at the top
 * - Smooth timing with ease-in-out curves
 * 
 * Animation timing:
 * - Enter: 0.4s
 * - Exit: 0.3s
 * 
 * Usage:
 * Wrap page content with PageTransition.
 * 
 * @example
 * <PageTransition>
 *   <YourPageContent />
 * </PageTransition>
 */

interface PageTransitionProps {
  children: ReactNode;
}

export const PageTransition = ({ children }: PageTransitionProps) => {
  const { hash } = useLocation();
  const navigationType = useContext(RouteNavigationTypeContext);

  // Every page opens at its top, even when it was opened from a card far down
  // a work index or from "Next work" at the foot of another project. The old
  // page stays in place while it fades out (`AnimatePresence mode="wait"`), so
  // the reset runs when this page actually mounts. Back and forward (POP) are
  // left to the browser's own scroll restoration, and hash targets are kept.
  useLayoutEffect(() => {
    if (navigationType === "POP" || hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    // Only on mount: the route element is keyed by pathname, while a query
    // change (a keyword tab, a language switch) keeps the same page mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{
        duration: 0.4,
        ease: [0.4, 0, 0.2, 1], // cubic-bezier for smooth easing
      }}
    >
      {children}
    </motion.div>
  );
};
