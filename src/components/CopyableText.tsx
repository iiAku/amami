import { Button, Popover, cn } from "@amami/components";
import { formatPkh, truncateMiddle } from "@amami/tezos";

import { type ComponentProps, useEffect, useRef, useState } from "react";

import { FileCopyIcon } from "../assets/icons";
import { CopiedNotice } from "./CopiedNotice";

export const CopyableAddress = ({
  pkh,
  formatAddress = true,
  copyable = true,
  copyIconSize = 16,
  truncateLength,
  textClassName,
  ...rest
}: {
  pkh: string;
  formatAddress?: boolean;
  copyable?: boolean;
  copyIconSize?: number;
  truncateLength?: number;
  textClassName?: string;
} & ComponentProps<"div">) => {
  const displayText = formatAddress ? formatPkh(pkh) : pkh;

  return (
    <CopyableText
      copyIconSize={copyIconSize}
      copyValue={copyable ? pkh : undefined}
      textClassName={textClassName}
      displayText={
        truncateLength === undefined ? displayText : truncateMiddle(displayText, truncateLength)
      }
      {...rest}
    />
  );
};

export const CopyableText = ({
  displayText,
  copyValue,
  copyAriaLabel = "Copy address",
  copyIconSize,
  textClassName,
  className,
  ...rest
}: {
  displayText: string;
  copyValue?: string;
  copyAriaLabel?: string;
  copyIconSize?: number;
  textClassName?: string;
} & ComponentProps<"div">) => {
  const [copied, setCopied] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(
    () => () => {
      if (closeTimer.current !== undefined) {
        clearTimeout(closeTimer.current);
      }
    },
    []
  );

  const onClickCopyIcon = async () => {
    if (!copyValue) {
      return;
    }

    await navigator.clipboard.writeText(copyValue);

    if (closeTimer.current !== undefined) {
      clearTimeout(closeTimer.current);
    }
    setCopied(true);
    closeTimer.current = setTimeout(() => setCopied(false), 1000);
  };

  return (
    <div {...rest} className={cn("flex items-center min-inline-0", className)}>
      <p className={cn("me-1.5 text-sm text-gray-400", textClassName)}>{displayText}</p>
      {copyValue && (
        <Popover.Root
          onOpenChange={({ open }) => {
            if (!open) {
              setCopied(false);
            }
          }}
          open={copied}
          positioning={{ placement: "bottom" }}
        >
          <Button
            aria-expanded={copied}
            aria-label={copyAriaLabel}
            className="
              ms-1 grid shrink-0 place-items-center rounded-sm text-gray-300
              transition-colors block-4
              hover:text-green
            "
            onClick={onClickCopyIcon}
            unstyled
          >
            <FileCopyIcon
              className="block-full inline-full"
              height={copyIconSize}
              stroke="currentColor"
              width={copyIconSize}
            />
          </Button>
          <Popover.Positioner>
            <CopiedNotice />
          </Popover.Positioner>
        </Popover.Root>
      )}
    </div>
  );
};
