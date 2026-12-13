import {
  type ButtonHTMLAttributes,
  type ComponentPropsWithoutRef,
  type ReactNode,
  forwardRef,
} from "react";

import { Spinner } from "./primitives";
import { cn } from "./utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "plain"
  | "tertiary"
  | "warning"
  | "ghost"
  | "outline"
  | "specialCTA"
  | "CTAWithIcon"
  | "popover"
  | "unstyled";

export type ButtonSize = "xs" | "sm" | "md" | "lg";

const baseClasses =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green disabled:cursor-default";

const sizeClasses: Record<ButtonSize, string> = {
  xs: "h-6 min-w-6 px-2 text-xs",
  sm: "h-8 min-w-8 px-3 text-sm",
  md: "h-[38px] min-w-[38px] px-4 text-sm",
  lg: "h-12 min-w-12 px-4 text-base",
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "rounded-md border border-green/60 bg-green/10 text-green-light hover:border-green-light hover:bg-green/20 disabled:border-gray-600 disabled:bg-transparent disabled:text-gray-450",
  secondary:
    "rounded-md border border-gray-500 bg-transparent text-gray-200 hover:border-gray-600 hover:bg-gray-600 disabled:text-gray-450",
  tertiary:
    "rounded-md border border-gray-500 bg-transparent hover:border-gray-600 hover:bg-gray-600 disabled:text-gray-450",
  plain: "bg-transparent p-0 hover:bg-transparent",
  warning:
    "rounded-md bg-orange text-white hover:bg-orange-light disabled:bg-gray-500 disabled:text-gray-450",
  ghost: "rounded-md bg-transparent hover:bg-gray-800 disabled:text-gray-450",
  outline:
    "rounded-md border border-gray-500 bg-transparent hover:border-gray-600 hover:bg-gray-600 disabled:text-gray-450",
  specialCTA: "bg-transparent p-0 text-green-light hover:text-green disabled:text-gray-450",
  CTAWithIcon:
    "gap-0! font-normal! bg-transparent px-[7px] py-2 text-gray-300 stroke-gray-450 hover:text-green hover:stroke-green disabled:text-gray-450",
  popover:
    "h-6 w-full justify-end bg-transparent p-0 text-sm text-gray-300 stroke-gray-450 hover:text-green hover:stroke-green disabled:text-gray-450",
  unstyled: "border-0 bg-transparent p-0",
};

const isCustomSized = (variant: ButtonVariant) =>
  ["specialCTA", "CTAWithIcon", "popover", "unstyled"].includes(variant);

const getButtonClassName = ({
  className,
  size = "md",
  unstyled = false,
  variant = "primary",
}: {
  className?: string;
  size?: ButtonSize;
  unstyled?: boolean;
  variant?: ButtonVariant;
}) => {
  const resolvedVariant = unstyled ? "unstyled" : variant;

  return cn(
    baseClasses,
    !isCustomSized(resolvedVariant) && sizeClasses[size],
    variantClasses[resolvedVariant],
    className
  );
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingText?: ReactNode;
  unstyled?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    children,
    className,
    disabled,
    leftIcon,
    loading = false,
    loadingText,
    rightIcon,
    size = "md",
    type = "button",
    unstyled = false,
    variant = "primary",
    ...props
  },
  ref
) {
  return (
    <button
      className={getButtonClassName({ className, size, unstyled, variant })}
      disabled={disabled || loading}
      ref={ref}
      type={type}
      {...props}
    >
      {loading ? (
        <>
          <Spinner />
          {loadingText}
        </>
      ) : (
        <>
          {leftIcon}
          {children}
          {rightIcon}
        </>
      )}
    </button>
  );
});

export interface ButtonLinkProps extends ComponentPropsWithoutRef<"a"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  unstyled?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink(
  {
    children,
    className,
    leftIcon,
    rightIcon,
    size = "md",
    unstyled = false,
    variant = "primary",
    ...props
  },
  ref
) {
  return (
    <a
      className={getButtonClassName({ className, size, unstyled, variant })}
      ref={ref}
      {...props}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </a>
  );
});

export interface IconButtonProps extends Omit<ButtonProps, "leftIcon" | "rightIcon" | "children"> {
  "aria-label": string;
  children: ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { size = "md", variant = "ghost", ...props },
  ref
) {
  return <Button ref={ref} size={size} variant={variant} {...props} />;
});
