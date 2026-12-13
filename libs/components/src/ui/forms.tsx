import {
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  createContext,
  forwardRef,
  useContext,
  useId,
  useState,
} from "react";

import { cn } from "./utils";

type FieldContextValue = {
  controlId: string;
  errorId: string;
  invalid: boolean;
};

const FieldContext = createContext<FieldContextValue | undefined>(undefined);

const useFieldContext = () => useContext(FieldContext);

type FieldRootProps = HTMLAttributes<HTMLDivElement> & {
  disabled?: boolean;
  invalid?: boolean;
  readOnly?: boolean;
  required?: boolean;
};

const FieldRoot = forwardRef<HTMLDivElement, FieldRootProps>(function FieldRoot(
  { className, disabled, invalid = false, readOnly, required, ...props },
  ref
) {
  const id = useId();

  return (
    <FieldContext.Provider value={{ controlId: `${id}-control`, errorId: `${id}-error`, invalid }}>
      <div
        className={cn("flex flex-col inline-full", className)}
        data-disabled={disabled ? "" : undefined}
        data-invalid={invalid ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
        data-required={required ? "" : undefined}
        ref={ref}
        {...props}
      />
    </FieldContext.Provider>
  );
});

type FieldLabelProps = LabelHTMLAttributes<HTMLLabelElement> & {
  size?: "default" | "sm";
};

const FieldLabel = forwardRef<HTMLLabelElement, FieldLabelProps>(
  function FieldLabel({ className, htmlFor, size = "default", ...props }, ref) {
    const field = useFieldContext();

    return (
      <label
        className={cn(
          size === "sm"
            ? "mbe-1 block font-mono text-xs font-medium text-gray-400"
            : "mbe-3 block text-base font-semibold text-white",
          className
        )}
        htmlFor={htmlFor ?? field?.controlId}
        ref={ref}
        {...props}
      />
    );
  }
);

const FieldErrorText = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement>>(
  function FieldErrorText({ className, ...props }, ref) {
    const field = useFieldContext();

    return (
      <span
        className={cn("mbs-2 text-sm text-orange", className)}
        id={field?.errorId}
        ref={ref}
        role="alert"
        {...props}
      />
    );
  }
);

export const Field = {
  Root: FieldRoot,
  Label: FieldLabel,
  ErrorText: FieldErrorText,
};

const inputBaseClasses =
  "w-full rounded-md border border-gray-500 bg-gray-800 text-white placeholder:text-gray-450 transition-colors hover:border-gray-450 focus:border-gray-450 focus:outline-none disabled:cursor-default disabled:opacity-60 aria-[invalid=true]:border-orange";

const inputSizeClasses: Record<"md" | "sm", string> = {
  md: "h-12 px-4 text-base",
  sm: "h-8 px-2 text-sm",
};

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  size?: "md" | "sm";
  variant?: "filled" | "unstyled";
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, id, size = "md", variant = "filled", ...props },
  ref
) {
  const field = useFieldContext();

  return (
    <input
      aria-describedby={field?.invalid ? field.errorId : undefined}
      aria-invalid={field?.invalid || undefined}
      className={cn(
        variant === "filled"
          ? cn(inputBaseClasses, inputSizeClasses[size])
          : `
            border-0 bg-transparent p-0 text-inherit block-auto inline-full
            focus:outline-none
          `,
        className
      )}
      id={id ?? field?.controlId}
      ref={ref}
      {...props}
    />
  );
});

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, id, ...props },
  ref
) {
  const field = useFieldContext();

  return (
    <textarea
      aria-describedby={field?.invalid ? field.errorId : undefined}
      aria-invalid={field?.invalid || undefined}
      className={cn(
        `
          rounded-sm border border-gray-500 bg-gray-800 px-3 py-2 text-base
          text-white transition-colors inline-full min-block-32.5
          placeholder:text-gray-450
          hover:border-gray-450
          focus:border-gray-450 focus:outline-none
          disabled:cursor-default disabled:opacity-60
          aria-invalid:border-orange
        `,
        className
      )}
      id={id ?? field?.controlId}
      ref={ref}
      {...props}
    />
  );
});

type InputGroupProps = HTMLAttributes<HTMLDivElement> & {
  endElement?: ReactNode;
  endElementProps?: HTMLAttributes<HTMLSpanElement>;
  startElement?: ReactNode;
  startElementProps?: HTMLAttributes<HTMLSpanElement>;
};

export const InputGroup = forwardRef<HTMLDivElement, InputGroupProps>(function InputGroup(
  { children, className, endElement, endElementProps, startElement, startElementProps, ...props },
  ref
) {
  return (
    <div
      className={cn(
        "relative flex items-center inline-full",
        endElement && "[&_input]:pe-12",
        startElement && "[&_input]:ps-12",
        className
      )}
      ref={ref}
      {...props}
    >
      {startElement && (
        <span
          className="
            absolute inset-s-3 inset-bs-1/2 flex -translate-y-1/2 items-center
          "
          {...startElementProps}
        >
          {startElement}
        </span>
      )}
      {children}
      {endElement && (
        <span
          className="
            absolute inset-e-3 inset-bs-1/2 flex -translate-y-1/2 items-center
          "
          {...endElementProps}
        >
          {endElement}
        </span>
      )}
    </div>
  );
});

type CheckboxContextValue = {
  checked: boolean;
  disabled: boolean;
};

const CheckboxContext = createContext<CheckboxContextValue | undefined>(undefined);

type CheckboxRootProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> & {
  children?: ReactNode;
  onCheckedChange?: (details: { checked: boolean }) => void;
  onChange?: InputHTMLAttributes<HTMLInputElement>["onChange"];
};

const CheckboxRoot = forwardRef<HTMLInputElement, CheckboxRootProps>(function CheckboxRoot(
  {
    checked: checkedProp,
    children,
    className,
    defaultChecked,
    disabled = false,
    onChange,
    onCheckedChange,
    ...props
  },
  ref
) {
  const [internalChecked, setInternalChecked] = useState(defaultChecked ?? false);
  const checked = checkedProp ?? internalChecked;

  return (
    <label
      className={cn(
        "inline-flex items-center gap-2",
        disabled ? "cursor-default" : "cursor-pointer",
        className
      )}
    >
      <input
        checked={checkedProp}
        className="peer sr-only"
        defaultChecked={defaultChecked}
        disabled={disabled}
        onChange={event => {
          setInternalChecked(event.target.checked);
          onChange?.(event);
          onCheckedChange?.({ checked: event.target.checked });
        }}
        ref={ref}
        type="checkbox"
        {...props}
      />
      <CheckboxContext.Provider value={{ checked, disabled }}>{children}</CheckboxContext.Provider>
    </label>
  );
});

const CheckboxControl = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement>>(
  function CheckboxControl({ className, ...props }, ref) {
    const context = useContext(CheckboxContext);

    return (
      <span
        aria-hidden="true"
        className={cn(
          `
            flex shrink-0 items-center justify-center rounded-sm border-2
            border-gray-400 bg-transparent text-white transition-colors block-5
            inline-5
            peer-focus-visible:outline-2 peer-focus-visible:outline-green
          `,
          context?.checked && "border-green bg-green",
          context?.disabled && "opacity-60",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

const CheckboxIndicator = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement>>(
  function CheckboxIndicator({ className, ...props }, ref) {
    const context = useContext(CheckboxContext);

    if (!context?.checked) {
      return null;
    }

    return (
      <span className={cn("flex items-center justify-center", className)} ref={ref} {...props}>
        <svg aria-hidden="true" fill="none" height="10" viewBox="0 0 12 10" width="12">
          <path
            d="M1 5L4.5 8.5L11 1.5"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
          />
        </svg>
      </span>
    );
  }
);

const CheckboxLabel = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement>>(
  function CheckboxLabel({ className, ...props }, ref) {
    return <span className={cn("text-sm", className)} ref={ref} {...props} />;
  }
);

export const Checkbox = {
  Root: CheckboxRoot,
  HiddenInput: () => null,
  Control: CheckboxControl,
  Indicator: CheckboxIndicator,
  Label: CheckboxLabel,
};

type SwitchContextValue = {
  checked: boolean;
  disabled: boolean;
  setChecked: (checked: boolean) => void;
};

const SwitchContext = createContext<SwitchContextValue | undefined>(undefined);

type SwitchRootProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> & {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (details: { checked: boolean }) => void;
  children?: ReactNode;
  variant?: string;
};

const SwitchRoot = forwardRef<HTMLButtonElement, SwitchRootProps>(function SwitchRoot(
  {
    checked: checkedProp,
    children,
    className,
    defaultChecked = false,
    disabled = false,
    onCheckedChange,
    ...props
  },
  ref
) {
  const [internalChecked, setInternalChecked] = useState(defaultChecked);
  const checked = checkedProp ?? internalChecked;

  const setChecked = (value: boolean) => {
    setInternalChecked(value);
    onCheckedChange?.({ checked: value });
  };

  return (
    <SwitchContext.Provider value={{ checked, disabled, setChecked }}>
      <button
        aria-checked={checked}
        className={cn("inline-flex items-center gap-2", className)}
        disabled={disabled}
        onClick={() => setChecked(!checked)}
        ref={ref}
        role="switch"
        type="button"
        {...props}
      >
        {children}
      </button>
    </SwitchContext.Provider>
  );
});

const SwitchControl = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement>>(
  function SwitchControl({ className, ...props }, ref) {
    const context = useContext(SwitchContext);

    return (
      <span
        className={cn(
          `
            relative inline-flex shrink-0 rounded-full bg-gray-600 p-0.5
            transition-colors block-5 inline-9
          `,
          context?.checked && "bg-green",
          context?.disabled && "opacity-60",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

const SwitchThumb = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement>>(
  function SwitchThumb({ className, ...props }, ref) {
    const context = useContext(SwitchContext);

    return (
      <span
        className={cn(
          "block rounded-full bg-white transition-transform block-4 inline-4",
          context?.checked && "translate-x-4",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

export const Switch = {
  Root: SwitchRoot,
  HiddenInput: () => null,
  Control: SwitchControl,
  Thumb: SwitchThumb,
};

type RadioGroupContextValue = {
  disabled: boolean;
  name?: string;
  onValueChange?: (details: { value: string }) => void;
  value?: string;
};

const RadioGroupContext = createContext<RadioGroupContextValue | undefined>(undefined);

type RadioGroupRootProps = HTMLAttributes<HTMLDivElement> & {
  disabled?: boolean;
  variant?: string;
  name?: string;
  onValueChange?: (details: { value: string }) => void;
  value?: string;
};

const RadioGroupRoot = forwardRef<HTMLDivElement, RadioGroupRootProps>(function RadioGroupRoot(
  { className, disabled = false, name, onValueChange, value, ...props },
  ref
) {
  return (
    <RadioGroupContext.Provider value={{ disabled, name, onValueChange, value }}>
      <div className={cn("flex flex-col", className)} ref={ref} role="radiogroup" {...props} />
    </RadioGroupContext.Provider>
  );
});

type RadioGroupItemProps = HTMLAttributes<HTMLLabelElement> & {
  value: string;
};

const RadioGroupItem = forwardRef<HTMLLabelElement, RadioGroupItemProps>(function RadioGroupItem(
  { children, className, value, ...props },
  ref
) {
  const context = useContext(RadioGroupContext);

  return (
    <label
      className={cn(
        "flex items-center gap-3",
        context?.disabled ? "cursor-default opacity-60" : "cursor-pointer",
        className
      )}
      ref={ref}
      {...props}
    >
      <input
        checked={context?.value === value}
        className="peer sr-only"
        disabled={context?.disabled}
        name={context?.name}
        onChange={() => context?.onValueChange?.({ value })}
        type="radio"
        value={value}
      />
      {children}
    </label>
  );
});

const RadioGroupItemIndicator = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement>>(
  function RadioGroupItemIndicator({ className, ...props }, ref) {
    return (
      <span
        className={cn(
          `
            flex shrink-0 items-center justify-center rounded-full border
            border-gray-400 bg-transparent block-4 inline-4
          `,
          `
            peer-checked:border-green peer-checked:bg-green
            peer-focus-visible:outline-2 peer-focus-visible:outline-green
          `,
          className
        )}
        ref={ref}
        {...props}
      >
        <span className="
          hidden rounded-full bg-white block-1.5 inline-1.5
          peer-checked:block
        " />
      </span>
    );
  }
);

const RadioGroupItemText = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement>>(
  function RadioGroupItemText({ className, ...props }, ref) {
    return <span className={cn(className)} ref={ref} {...props} />;
  }
);

export const RadioGroup = {
  Root: RadioGroupRoot,
  Item: RadioGroupItem,
  ItemHiddenInput: () => null,
  ItemIndicator: RadioGroupItemIndicator,
  ItemText: RadioGroupItemText,
};

type NativeSelectRootProps = HTMLAttributes<HTMLDivElement>;

const NativeSelectRoot = forwardRef<HTMLDivElement, NativeSelectRootProps>(
  function NativeSelectRoot({ className, ...props }, ref) {
    return <div className={cn("relative inline-full", className)} ref={ref} {...props} />;
  }
);

const NativeSelectField = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function NativeSelectField({ className, ...props }, ref) {
    return (
      <select
        className={cn(
          `
            appearance-none rounded-sm border border-gray-500 bg-gray-800 px-3
            pe-10 text-base text-white transition-colors block-12 inline-full
            hover:border-gray-450
            focus:border-gray-450 focus:outline-none
            disabled:cursor-default disabled:opacity-60
          `,
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

const NativeSelectIndicator = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement>>(
  function NativeSelectIndicator({ className, ...props }, ref) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          `
            pointer-events-none absolute inset-e-3 inset-bs-1/2 -translate-y-1/2
            text-gray-400
          `,
          className
        )}
        ref={ref}
        {...props}
      >
        <svg fill="none" height="8" viewBox="0 0 14 8" width="14">
          <path
            d="M1 1L7 7L13 1"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
          />
        </svg>
      </span>
    );
  }
);

export const NativeSelect = {
  Root: NativeSelectRoot,
  Field: NativeSelectField,
  Indicator: NativeSelectIndicator,
};
