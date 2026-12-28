import { useEffect, useRef, useState } from "react";

/** The width of an element in pixels. Charts are drawn for this width, so that text keeps its size on a phone. */
export function useWidth<T extends HTMLElement>(first = 720) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(first);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => entry && setWidth(Math.max(280, entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}
