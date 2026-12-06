"use client";
import { useEffect, useState } from "react";

/** Recharts/requestAnimationFrame-driven animation ignores the CSS `prefers-reduced-motion`
 * override in globals.css (that only disables CSS animations/transitions), so components
 * animating via JS must check this explicitly. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    // matchMedia only exists client-side; reading it post-mount avoids an SSR mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  return reduced;
}
