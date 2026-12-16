import { truncateMiddle } from "@amami/tezos";

import { CopyableText } from "../../CopyableText";
import { DetailRow } from "../../DetailRow";

const PUBLIC_INFO_VALUE_LENGTH = 36;

export const PublicInfoRow = ({
  label,
  value,
  copyLabel,
  emptyText = "Not available",
  testId,
  className,
}: {
  label: string;
  value?: string;
  copyLabel?: string;
  emptyText?: string;
  testId?: string;
  className?: string;
}) => {
  const displayValue = value
    ? truncateMiddle(value, PUBLIC_INFO_VALUE_LENGTH)
    : emptyText;

  return (
    <DetailRow
      className={className}
      data-testid={testId ?? label}
      label={label}
      value={
        value ? (
          copyLabel ? (
            <CopyableText
              copyAriaLabel={copyLabel}
              copyValue={value}
              displayText={displayValue}
              textClassName="font-mono break-all text-white!"
              title={value}
            />
          ) : (
            <span className="break-all" title={value}>
              {displayValue}
            </span>
          )
        ) : (
          <span className="text-gray-450">{emptyText}</span>
        )
      }
    />
  );
};
