import { type ComponentProps } from "react";
import { useAccountBalance } from "@amami/state";
import { type RawPkh, prettyTezAmount, prettyTezAmountTruncated } from "@amami/tezos";
import { cn } from "@amami/components";

import { PrettyNumber } from "./PrettyNumber";

export const AccountBalance = ({
  address,
  balanceDecimals,
  className,
  size,
  numberProps,
  ...props
}: {
  address: RawPkh;
  balanceDecimals?: number;
  size?: "md" | "lg";
  numberProps?: ComponentProps<"div">;
} & ComponentProps<"div">) => {
  const balance = useAccountBalance(address);

  if (balance === undefined) {
    return null;
  }

  const balanceInTez =
    balanceDecimals === undefined
      ? prettyTezAmount(balance)
      : prettyTezAmountTruncated(balance, balanceDecimals);

  return (
    <div
      data-testid="account-balance"
      {...props}
      className={`
        overflow-hidden text-end
        ${className ?? ""}
      `}
    >
      <PrettyNumber
        number={balanceInTez}
        size={size}
        {...numberProps}
        className={cn("font-mono", numberProps?.className)}
      />
    </div>
  );
};
