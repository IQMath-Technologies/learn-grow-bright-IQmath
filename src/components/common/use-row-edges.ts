import { useEffect, useState, type RefObject } from "react";

/** Says whether a sideways row has more to show before or after what is visible. */
export function useRowEdges(row: RefObject<HTMLElement | null>) {
  const [edges, setEdges] = useState({ before: false, after: false });

  useEffect(() => {
    const element = row.current;
    if (!element) return;
    const measure = () => {
      const before = element.scrollLeft > 4;
      const after = element.scrollLeft + element.clientWidth < element.scrollWidth - 4;
      setEdges((old) => (old.before === before && old.after === after ? old : { before, after }));
    };
    const resized = new ResizeObserver(measure);
    resized.observe(element);
    for (const child of element.children) resized.observe(child);
    element.addEventListener("scroll", measure, { passive: true });
    return () => {
      resized.disconnect();
      element.removeEventListener("scroll", measure);
    };
  }, [row]);

  return edges;
}

/** Moves a sideways row by most of its width. */
export function moveRow(element: HTMLElement | null, direction: 1 | -1) {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element?.scrollBy({ left: direction * element.clientWidth * 0.8, behavior: calm ? "auto" : "smooth" });
}
