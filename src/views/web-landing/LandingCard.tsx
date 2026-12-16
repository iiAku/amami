import { type PropsWithChildren, type ReactNode } from "react";

import { cn } from "../web-ui";

export const LandingCard = ({
  as: Component = "div",
  children,
  className,
  highlighted = false,
}: PropsWithChildren<{
  as?: "article" | "div";
  className?: string;
  highlighted?: boolean;
}>) => (
  <Component
    className={cn(
      "rounded-xl border bg-gray-900 p-6",
      highlighted ? "border-green/50" : "border-gray-700",
      className
    )}
  >
    {children}
  </Component>
);

export const LandingCardHeader = ({
  action,
  icon,
  iconTone = "neutral",
  subtitle,
  title,
}: {
  action?: ReactNode;
  icon: ReactNode;
  iconTone?: "accent" | "neutral";
  subtitle?: string;
  title: string;
}) => (
  <div className="flex items-start gap-3 text-start">
    <div
      className={cn(
        `
          flex shrink-0 items-center justify-center rounded-lg block-11
          inline-11
        `,
        iconTone === "accent" ? "bg-green/10 text-green-light" : `
          bg-gray-800 text-gray-300
        `
      )}
    >
      {icon}
    </div>
    <div className="flex-1 min-inline-0">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-white">{title}</h3>
        {action}
      </div>
      {subtitle && <p className="mbs-2 text-sm/normal text-gray-400">{subtitle}</p>}
    </div>
  </div>
);
