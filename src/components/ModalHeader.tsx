import { Dialog, cn } from "@amami/components";
import { type ReactNode } from "react";

const ICON_TONES = {
  neutral: "bg-gray-800",
  warning: "bg-orange/10",
} as const;

export const ModalHeader = ({
  children,
  className,
  icon,
  iconTone = "neutral",
  subtitle,
  subtitleTestId,
  title,
}: {
  children?: ReactNode;
  className?: string;
  icon: ReactNode;
  iconTone?: keyof typeof ICON_TONES;
  subtitle?: ReactNode;
  subtitleTestId?: string;
  title: string;
}) => (
  <Dialog.Header className={cn("flex items-start gap-3 text-start", className)}>
    <div
      className={cn(`
        flex shrink-0 items-center justify-center rounded-lg
        block-11 inline-11
      `, ICON_TONES[iconTone])}
    >
      {icon}
    </div>
    <div className="flex-1 pe-8 min-inline-0">
      <h2 className="font-semibold">{title}</h2>
      {subtitle && (
        <p className="mbs-2 text-sm/normal text-gray-400" data-testid={subtitleTestId}>
          {subtitle}
        </p>
      )}
      {children}
    </div>
  </Dialog.Header>
);
