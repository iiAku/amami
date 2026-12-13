import {
  type Placement,
  autoUpdate,
  flip,
  offset,
  shift,
  useFloating,
} from "@floating-ui/react";
import {
  type CSSProperties,
  type HTMLAttributes,
  type ReactElement,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import { useTopLayerElement } from "./top-layer";
import { cn } from "./utils";

type PopoverContextValue = {
  close: () => void;
  floatingStyles: CSSProperties;
  open: boolean;
  placement: string;
  setFloating: (node: HTMLElement | null) => void;
  setOpen: (open: boolean) => void;
};

const PopoverContext = createContext<PopoverContextValue | undefined>(undefined);

type PopoverRootProps = HTMLAttributes<HTMLDivElement> & {
  autoFocus?: boolean;
  children: ReactNode;
  closeOnInteractOutside?: boolean;
  onOpenChange?: (details: { open: boolean }) => void;
  open?: boolean;
  placement?: string;
  positioning?: { placement?: string };
};

const PopoverRoot = forwardRef<HTMLDivElement, PopoverRootProps>(function PopoverRoot(
  {
    autoFocus: _autoFocus,
    children,
    className,
    closeOnInteractOutside = true,
    onOpenChange,
    open: openProp,
    placement,
    positioning,
    ...props
  },
  ref
) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [internalOpen, setInternalOpen] = useState(false);
  const open = openProp ?? internalOpen;
  const resolvedPlacement = placement ?? positioning?.placement ?? "bottom-start";

  const { refs, floatingStyles } = useFloating({
    open,
    placement: resolvedPlacement as Placement,
    strategy: "fixed",
    middleware: [offset(6), flip({ padding: 8 }), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      refs.setReference(node);

      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref, refs]
  );

  const setOpen = (nextOpen: boolean) => {
    if (openProp === undefined) {
      setInternalOpen(nextOpen);
    }

    onOpenChange?.({ open: nextOpen });
  };

  useEffect(() => {
    if (!open) {
      return;
    }

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const isInside =
        rootRef.current?.contains(target) || refs.floating.current?.contains(target);

      if (!isInside && closeOnInteractOutside) {
        setOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  });

  return (
    <PopoverContext.Provider
      value={{
        close: () => setOpen(false),
        floatingStyles,
        open,
        placement: resolvedPlacement,
        setFloating: refs.setFloating,
        setOpen,
      }}
    >
      <div className={cn("relative inline-flex", className)} ref={setRootRef} {...props}>
        {children}
      </div>
    </PopoverContext.Provider>
  );
});

type PopoverTriggerProps = HTMLAttributes<HTMLElement> & {
  asChild?: boolean;
  children: ReactElement | ReactNode;
};

const PopoverTrigger = forwardRef<HTMLButtonElement, PopoverTriggerProps>(function PopoverTrigger(
  { asChild, children, onClick, ...props },
  ref
) {
  const context = useContext(PopoverContext);

  const handleClick = (event: ReactMouseEvent<HTMLElement>) => {
    onClick?.(event);
    context?.setOpen(!context.open);
  };

  if (asChild && isValidElement(children)) {
    const childProps = children.props as {
      onClick?: (event: ReactMouseEvent<HTMLElement>) => void;
    };

    return cloneElement(children as ReactElement<Record<string, unknown>>, {
      onClick: (event: ReactMouseEvent<HTMLElement>) => {
        childProps.onClick?.(event);
        handleClick(event);
      },
    });
  }

  return (
    <button onClick={handleClick} ref={ref} type="button" {...props}>
      {children}
    </button>
  );
});

const PopoverPositioner = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function PopoverPositioner({ className, style, ...props }, ref) {
    const context = useContext(PopoverContext);
    const topLayerElement = useTopLayerElement();

    if (!context || typeof document === "undefined") {
      return null;
    }

    return createPortal(
      <div
        className={cn("z-50", className)}
        data-placement={context.placement}
        hidden={!context.open}
        ref={node => {
          context.setFloating(node);

          if (typeof ref === "function") {
            ref(node);
          } else if (ref) {
            ref.current = node;
          }
        }}
        style={{ ...context.floatingStyles, ...style }}
        {...props}
      />,
      topLayerElement ?? document.body
    );
  }
);

const PopoverContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function PopoverContent({ className, ...props }, ref) {
    return (
      <div
        className={cn(
          `
            rounded-xl border border-gray-600 bg-gray-800 shadow-xl inline-max
            max-inline-[calc(100vw-2rem)] min-inline-24
          `,
          className
        )}
        ref={ref}
        role="dialog"
        {...props}
      />
    );
  }
);

const PopoverBody = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function PopoverBody(
  { className, ...props },
  ref
) {
  return <div className={cn("p-3", className)} ref={ref} {...props} />;
});

const PopoverArrow = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function PopoverArrow({ className, ...props }, ref) {
    return (
      <div
        className={cn(
          `
            absolute inset-s-1/2 -inset-bs-1 -translate-x-1/2 rotate-45 border-s
            border-bs border-gray-600 bg-gray-800 block-2 inline-2
          `,
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

export const Popover = {
  Root: PopoverRoot,
  Trigger: PopoverTrigger,
  Positioner: PopoverPositioner,
  Content: PopoverContent,
  Body: PopoverBody,
  Arrow: PopoverArrow,
};

type MenuContextValue = {
  close: () => void;
  closeOnSelect: boolean;
};

const MenuContext = createContext<MenuContextValue | undefined>(undefined);

type MenuRootProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  closeOnSelect?: boolean;
  onOpenChange?: (details: { open: boolean }) => void;
  open?: boolean;
  positioning?: { placement?: string };
};

const MenuRoot = forwardRef<HTMLDivElement, MenuRootProps>(function MenuRoot(
  { children, className, closeOnSelect = true, onOpenChange, open, positioning, ...props },
  ref
) {
  return (
    <PopoverRoot
      className={className}
      closeOnInteractOutside
      onOpenChange={onOpenChange}
      open={open}
      positioning={positioning}
      ref={ref}
      {...props}
    >
      <MenuContext.Provider value={{ close: () => onOpenChange?.({ open: false }), closeOnSelect }}>
        {children}
      </MenuContext.Provider>
    </PopoverRoot>
  );
});

const MenuTrigger = PopoverTrigger;
const MenuPositioner = PopoverPositioner;
const MenuContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function MenuContent(
  { className, ...props },
  ref
) {
  return (
    <div
      className={cn("rounded-lg border border-gray-600 bg-gray-800 shadow-xl", className)}
      ref={ref}
      role="menu"
      {...props}
    />
  );
});

type MenuItemProps = HTMLAttributes<HTMLButtonElement> & {
  value?: string;
};

const MenuItem = forwardRef<HTMLButtonElement, MenuItemProps>(function MenuItem(
  { children, className, onClick, ...props },
  ref
) {
  const popover = useContext(PopoverContext);
  const menu = useContext(MenuContext);

  return (
    <button
      className={cn("flex items-center text-start inline-full", className)}
      onClick={event => {
        onClick?.(event);

        if (menu?.closeOnSelect) {
          popover?.close();
        }
      }}
      ref={ref}
      role="menuitem"
      type="button"
      {...props}
    >
      {children}
    </button>
  );
});

export const Menu = {
  Root: MenuRoot,
  Trigger: MenuTrigger,
  Positioner: MenuPositioner,
  Content: MenuContent,
  Item: MenuItem,
};

export interface TooltipProps {
  children: ReactNode;
  content: ReactNode;
  contentProps?: HTMLAttributes<HTMLDivElement> & Record<string, unknown>;
  defaultOpen?: boolean;
  disabled?: boolean;
  openDelay?: number;
  portalled?: boolean;
  positioning?: { placement?: string };
  showArrow?: boolean;
}

export const Tooltip = forwardRef<HTMLDivElement, TooltipProps>(function Tooltip(
  {
    children,
    content,
    contentProps,
    defaultOpen = false,
    disabled,
    openDelay: _openDelay,
    portalled: _portalled,
    positioning,
    showArrow: _showArrow,
  },
  ref
) {
  const [open, setOpen] = useState(defaultOpen);
  const topLayerElement = useTopLayerElement();
  const { refs, floatingStyles } = useFloating({
    open,
    placement: (positioning?.placement ?? "top") as Placement,
    strategy: "fixed",
    middleware: [offset(8), flip({ padding: 8 }), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });

  if (disabled) {
    return <>{children}</>;
  }

  const {
    background,
    backgroundColor,
    border,
    borderColor,
    borderRadius,
    className: contentClassName,
    padding,
    style,
    ...restContentProps
  } = (contentProps ?? {}) as Record<string, unknown> & {
    className?: string;
    style?: React.CSSProperties;
  };

  const setFloatingRef = (node: HTMLDivElement | null) => {
    refs.setFloating(node);

    if (typeof ref === "function") {
      ref(node);
    } else if (ref) {
      ref.current = node;
    }
  };

  return (
    <span
      className="inline-flex"
      onBlur={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      ref={refs.setReference}
    >
      {children}
      {open && typeof document !== "undefined"
        ? createPortal(
          <div
            {...(restContentProps as HTMLAttributes<HTMLDivElement>)}
            className={cn(
              `
                pointer-events-none z-50 rounded-sm bg-gray-700 px-2 py-1
                text-xs whitespace-nowrap text-white shadow-sm
              `,
              contentClassName
            )}
            ref={setFloatingRef}
            role="tooltip"
            style={{
              ...floatingStyles,
              ...(background ? { background: background as string } : {}),
              ...(backgroundColor ? { backgroundColor: backgroundColor as string } : {}),
              ...(border ? { border: border as string } : {}),
              ...(borderColor ? { borderColor: borderColor as string } : {}),
              ...(borderRadius ? { borderRadius: borderRadius as string } : {}),
              ...(padding ? { padding: padding as string } : {}),
              ...style,
            }}
          >
            {content}
          </div>,
          topLayerElement ?? document.body
        )
        : null}
    </span>
  );
});
