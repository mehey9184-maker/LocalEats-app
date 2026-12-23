import { useEffect, useLayoutEffect, useRef } from "react";

// Screens that reopen where the person left them. Everything else starts at the top.
const REMEMBERED = new Set(["home", "discover", "explore", "order-history", "notifications", "profile"]);

export function useScreenScrollMemory(screen: string) {
  const positions = useRef(new Map<string, number>());
  const current = useRef(screen);

  useEffect(() => {
    const save = () => { positions.current.set(current.current, window.scrollY); };
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, []);

  useLayoutEffect(() => {
    if (current.current === screen) return;
    current.current = screen;
    window.scrollTo(0, REMEMBERED.has(screen) ? positions.current.get(screen) ?? 0 : 0);
  }, [screen]);
}
