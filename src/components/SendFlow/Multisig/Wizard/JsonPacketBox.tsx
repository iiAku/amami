import { Button, Textarea } from "@amami/components";

import { useEffect, useRef, useState } from "react";

const COPIED_DURATION = 2000;

export const JsonPacketBox = ({
  title,
  value,
  copyLabel = "Copy JSON",
  testId,
  copyTestId,
}: {
  title: string;
  value: string;
  copyLabel?: string;
  testId: string;
  copyTestId?: string;
}) => {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      if (timeoutRef.current !== undefined) {
        window.clearTimeout(timeoutRef.current);
      }
    },
    []
  );

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timeoutRef.current !== undefined) {
        window.clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = window.setTimeout(() => {
        setCopied(false);
        timeoutRef.current = undefined;
      }, COPIED_DURATION);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="rounded-lg border border-gray-800 bg-gray-900/40 p-3"
      data-testid={testId}
    >
      <div className="mbe-2 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-gray-200">{title}</p>
        <span className="font-mono text-[11px] text-gray-450">JSON</span>
      </div>
      <Textarea
        aria-label={title}
        className="font-mono text-xs min-block-36"
        data-testid={`${testId}-value`}
        readOnly
        value={value}
      />
      <Button
        className="mbs-2 inline-full"
        data-testid={copyTestId ?? `${testId}-copy`}
        onClick={() => void onCopy()}
        size="lg"
        type="button"
      >
        {copied ? "Copied" : copyLabel}
      </Button>
    </div>
  );
};
