import { useEffect, useRef } from "react";

/**
 * Calls `onIntersect` when the returned element enters the viewport (plus
 * `rootMargin`). Useful for infinite scroll sentinels.
 *
 * The observer is recreated whenever `enabled` changes, so a sentinel that is
 * still visible after loading a page triggers the callback again.
 */
export const useOnScreen = <T extends HTMLElement>({
  onIntersect,
  enabled = true,
  rootMargin = "200px",
}: {
  onIntersect: () => void;
  enabled?: boolean;
  rootMargin?: string;
}) => {
  const ref = useRef<T>(null);
  const callbackRef = useRef(onIntersect);

  useEffect(() => {
    callbackRef.current = onIntersect;
  }, [onIntersect]);

  useEffect(() => {
    const element = ref.current;

    if (!enabled || !element || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          callbackRef.current();
        }
      },
      { rootMargin }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [enabled, rootMargin]);

  return ref;
};
