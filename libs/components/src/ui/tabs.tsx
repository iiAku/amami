import {
  type ComponentPropsWithoutRef,
  type HTMLAttributes,
  createContext,
  forwardRef,
  useContext,
  useId,
  useState,
} from "react";

import { cn } from "./utils";

type TabsContextValue = {
  setValue: (value: string) => void;
  value: string;
};

const TabsContext = createContext<TabsContextValue | undefined>(undefined);

type TabsRootProps = HTMLAttributes<HTMLDivElement> & {
  defaultValue?: string;
  onValueChange?: (details: { value: string }) => void;
  value?: string;
};

const TabsRoot = forwardRef<HTMLDivElement, TabsRootProps>(function TabsRoot(
  { children, className, defaultValue, onValueChange, value: valueProp, ...props },
  ref
) {
  const fallbackValue = useId();
  const [internalValue, setInternalValue] = useState(defaultValue ?? fallbackValue);
  const value = valueProp ?? internalValue;

  const setValue = (nextValue: string) => {
    if (valueProp === undefined) {
      setInternalValue(nextValue);
    }

    onValueChange?.({ value: nextValue });
  };

  return (
    <TabsContext.Provider value={{ setValue, value }}>
      <div className={cn("flex flex-col", className)} ref={ref} {...props}>
        {children}
      </div>
    </TabsContext.Provider>
  );
});

const TabsList = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function TabsList(
  { className, ...props },
  ref
) {
  return (
    <div
      className={cn("flex items-center border-be-2 border-white/15", className)}
      ref={ref}
      role="tablist"
      {...props}
    />
  );
});

export type TabsTriggerProps = ComponentPropsWithoutRef<"button"> & {
  value: string;
};

const TabsTrigger = forwardRef<HTMLButtonElement, TabsTriggerProps>(function TabsTrigger(
  { className, value, ...props },
  ref
) {
  const context = useContext(TabsContext);
  const isActive = context?.value === value;

  return (
    <button
      aria-selected={isActive}
      className={cn(
        `
          -mbe-0.5 border-be-2 border-transparent px-3 pbe-2 text-sm
          text-gray-400 transition-colors
          hover:text-white
          aria-selected:border-orange
        `,
        isActive && "font-semibold text-white",
        className
      )}
      data-state={isActive ? "active" : "inactive"}
      onClick={() => context?.setValue(value)}
      ref={ref}
      role="tab"
      type="button"
      {...props}
    />
  );
});

const TabsContentGroup = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function TabsContentGroup({ className, ...props }, ref) {
    return <div className={cn("block-full", className)} ref={ref} {...props} />;
  }
);

type TabsContentProps = HTMLAttributes<HTMLDivElement> & {
  value: string;
};

const TabsContent = forwardRef<HTMLDivElement, TabsContentProps>(function TabsContent(
  { className, value, ...props },
  ref
) {
  const context = useContext(TabsContext);

  return (
    <div
      className={cn(className)}
      hidden={context?.value !== value}
      ref={ref}
      role="tabpanel"
      {...props}
    />
  );
});

export const Tabs = {
  Root: TabsRoot,
  List: TabsList,
  Trigger: TabsTrigger,
  ContentGroup: TabsContentGroup,
  Content: TabsContent,
};

/** Value of the closest {@link Tabs.Root}, undefined outside of one. */
export const useTabsValue = () => useContext(TabsContext)?.value;
