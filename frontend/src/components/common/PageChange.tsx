import { useEffect, useRef, useState } from "react";

/**
 * Tells people who use a screen reader or the keyboard that a new page is on screen: its title is read out,
 * and the keyboard carries on from the top of the page when the link they used is gone.
 */
export function PageChange({ page }: { page: string }) {
  const last = useRef(page);
  const [title, setTitle] = useState("");

  useEffect(() => {
    if (last.current === page) return;
    last.current = page;
    // A moment later, because the page sets its title and may place the focus itself.
    const timer = setTimeout(() => {
      setTitle(document.title);
      if (document.activeElement === document.body) document.querySelector<HTMLElement>("#main")?.focus({ preventScroll: true });
    }, 150);
    return () => clearTimeout(timer);
  }, [page]);

  return (
    <p aria-live="polite" className="sr-only">
      {title}
    </p>
  );
}
