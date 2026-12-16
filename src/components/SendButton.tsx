import { type ComponentProps } from "react";
import { Button, cn } from "@amami/components";

import { OutgoingArrow } from "../assets/icons";

export const SendButton = ({
  onClick,
  className,
  ...buttonProps
}: { onClick: () => void } & ComponentProps<typeof Button>) => (
  <Button
    onClick={onClick}
    variant="specialCTA"
    {...buttonProps}
    className={cn("min-inline-15", className)}
  >
    <OutgoingArrow className="block-4 inline-4" stroke="currentcolor" />
    <p className="text-sm font-medium">Send</p>
  </Button>
);
