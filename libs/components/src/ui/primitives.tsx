import {
  type ComponentPropsWithoutRef,
  type HTMLAttributes,
  type ReactNode,
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createPortal } from "react-dom";

import { cn } from "./utils";

export const Spinner = ({ className }: { className?: string }) => (
  <span
    aria-label="Loading"
    className={cn(
      `
        inline-block animate-spin rounded-full border-2 border-current
        border-bs-transparent block-4 inline-4
      `,
      className
    )}
    role="status"
  />
);

export const Separator = ({
  className,
  orientation = "horizontal",
  ...props
}: HTMLAttributes<HTMLDivElement> & { orientation?: "horizontal" | "vertical" }) => (
  <div
    aria-orientation={orientation}
    className={cn(
      "shrink-0 bg-white/10",
      orientation === "horizontal" ? "block-px inline-full" : `
        block-full inline-px
      `,
      className
    )}
    role="separator"
    {...props}
  />
);

/**
 * Capsule content primitive: every tag, pill or badge that displays text must
 * render its content through here so the mono family (the capsule rule) is
 * defined in one place. Derivatives style shape, color and layout only; they
 * must not override font family, size, weight, style, leading or tracking.
 */
export const Capsule = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<"div">>(
  function Capsule({ className, ...props }, ref) {
    return (
      <div
        className={cn("font-mono text-xs/normal font-normal", className)}
        ref={ref}
        {...props}
      />
    );
  }
);

export const AspectRatio = ({
  children,
  className,
  ratio = 1,
  style,
  ...props
}: HTMLAttributes<HTMLDivElement> & { ratio?: number }) => (
  <div
    className={cn("relative overflow-hidden", className)}
    style={{ aspectRatio: ratio, ...style }}
    {...props}
  >
    {children}
  </div>
);

type ImageProps = Omit<ComponentPropsWithoutRef<"img">, "onError"> & {
  fallbackSrc?: string;
  onError?: ComponentPropsWithoutRef<"img">["onError"];
};

export const Image = forwardRef<HTMLImageElement, ImageProps>(function Image(
  { alt = "", className, fallbackSrc, onError, src, ...props },
  ref
) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const currentSrc = failedSrc === src && fallbackSrc ? fallbackSrc : src;

  return (
    <img
      alt={alt}
      className={cn("block max-inline-full", className)}
      onError={event => {
        onError?.(event);

        if (fallbackSrc && failedSrc !== src && currentSrc !== fallbackSrc) {
          setFailedSrc(src ?? null);
        }
      }}
      ref={ref}
      src={currentSrc}
      {...props}
    />
  );
});

export const CloseButton = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<"button">>(
  function CloseButton({ className, ...props }, ref) {
    return (
      <button
        aria-label="Close"
        className={cn(
          `
            inline-flex items-center justify-center rounded-md text-gray-400
            transition-colors block-8 inline-8
            hover:bg-gray-800/70 hover:text-white
            focus-visible:outline-2 focus-visible:outline-offset-2
            focus-visible:outline-green
            disabled:pointer-events-none disabled:opacity-50
          `,
          className
        )}
        ref={ref}
        type="button"
        {...props}
      >
        <svg aria-hidden="true" fill="none" height="14" viewBox="0 0 14 14" width="14">
          <path
            d="M1 1L13 13M13 1L1 13"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.5"
          />
        </svg>
      </button>
    );
  }
);

export const PortalContainerContext = createContext<HTMLElement | null | undefined>(undefined);

export const Portal = ({
  children,
  container,
}: {
  children: ReactNode;
  container?: HTMLElement | null;
}) => {
  const contextContainer = useContext(PortalContainerContext);
  const target = container ?? (contextContainer === undefined ? document.body : contextContainer);

  if (!target) {
    return null;
  }

  return createPortal(children, target);
};

export const useDisclosure = ({ defaultOpen = false }: { defaultOpen?: boolean } = {}) => {
  const [open, setOpen] = useState(defaultOpen);

  return useMemo(
    () => ({
      open,
      onOpen: () => setOpen(true),
      onClose: () => setOpen(false),
      onToggle: () => setOpen(value => !value),
      setOpen,
    }),
    [open]
  );
};

export const useMediaQuery = (queries: string[]) => {
  const key = queries.join("|");
  const [matches, setMatches] = useState<boolean[]>(() =>
    queries.map(query => (typeof window === "undefined" ? false : window.matchMedia(query).matches))
  );

  useEffect(() => {
    const lists = key.split("|").map(query => window.matchMedia(query));
    const update = () => {
      const next = lists.map(list => list.matches);
      setMatches(previous =>
        previous.length === next.length && previous.every((value, index) => value === next[index])
          ? previous
          : next
      );
    };

    update();
    lists.forEach(list => list.addEventListener("change", update));

    return () => lists.forEach(list => list.removeEventListener("change", update));
  }, [key]);

  return matches;
};
