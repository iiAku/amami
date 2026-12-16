import { type ComponentProps, type ReactNode } from "react";
import { cn, useAddressKind } from "@amami/components";
import { type Address, formatPkh, truncateMiddle } from "@amami/tezos";

import { AddressTileIcon } from "./AddressTileIcon";
import { AccountBalance } from "../AccountBalance";
import { AddressTileAddress } from "./AddressTileAddress";

/**
 * Tile component for displaying account (owned / unknown) / contact / baker.
 *
 * Contains icon, label (optional), address and balance (optional).
 *
 * @param address - Account address.
 * @param flexProps - Defines component style.
 * @param expand - If true, the tile grows with its content instead of truncating it.
 * @param hideBalance - If true, balance will not be displayed.
 * @param rightElement - Element displayed on the right instead of the balance.
 */
export const AddressTile = ({
  address,
  balanceDecimals,
  expand = false,
  hideBalance = false,
  labelMaxLength,
  rightElement,
  showFullAddress = false,
  pkhVisibleChars,
  className,
  ...flexProps
}: {
  address: Address;
  balanceDecimals?: number;
  expand?: boolean;
  hideBalance?: boolean;
  labelMaxLength?: number;
  rightElement?: ReactNode;
  showFullAddress?: boolean;
  pkhVisibleChars?: number;
} & ComponentProps<"div">) => {
  const addressKind = useAddressKind(address);

  return (
    <div
      data-testid="address-tile"
      {...flexProps}
      className={cn(
        `
          flex items-center justify-between rounded-sm bg-gray-800 p-[9px_10px]
          inline-full
        `,
        expand ? "gap-4" : "gap-2.5",
        className
      )}
    >
      <div className={cn("flex items-center", !expand && "flex-1 min-inline-0")}>
        <AddressTileIcon addressKind={addressKind} size="sm" />

        {addressKind.type === "unknown" ? (
          <p
            className={cn(
              "ms-2.5 text-sm text-gray-300",
              showFullAddress && "flex-1 min-inline-0"
            )}
          >
            {showFullAddress ? (
              <AddressTileAddress address={address.pkh} />
            ) : pkhVisibleChars !== undefined ? (
              <span title={address.pkh}>{formatPkh(address.pkh, pkhVisibleChars)}</span>
            ) : (
              address.pkh
            )}
          </p>
        ) : (
          <>
            <div
              className={cn(
                "ms-2.5",
                showFullAddress
                  ? "flex flex-1 items-center gap-2 min-inline-0"
                  : expand
                    ? "whitespace-nowrap"
                    : "flex-1 overflow-hidden min-inline-0"
              )}
            >
              <h2
                className={cn(
                  "font-semibold",
                  showFullAddress
                    ? "shrink-0 truncate text-xs max-inline-28"
                    : expand
                      ? "text-sm whitespace-nowrap"
                      : "truncate text-sm"
                )}
                title={
                  showFullAddress || labelMaxLength !== undefined
                    ? (addressKind.label ?? undefined)
                    : undefined
                }
              >
                {labelMaxLength === undefined
                  ? addressKind.label
                  : truncateMiddle(addressKind.label ?? "", labelMaxLength)}
              </h2>
              {showFullAddress && (
                <AddressTileAddress address={addressKind.pkh} />
              )}
            </div>
            {!showFullAddress && (
              <p
                className={cn(
                  "text-xs text-gray-300",
                  expand ? "ms-3 whitespace-nowrap" : `
                    ms-2.5 shrink-0 whitespace-nowrap
                  `
                )}
                title={pkhVisibleChars !== undefined ? addressKind.pkh : undefined}
              >
                {formatPkh(addressKind.pkh, pkhVisibleChars)}
              </p>
            )}
          </>
        )}
      </div>

      {rightElement ??
        (!hideBalance && (
          <AccountBalance
            balanceDecimals={balanceDecimals}
            className="shrink-0"
            address={address.pkh}
            numberProps={expand ? undefined : { className: "max-inline-21.25" }}
          />
        ))}
    </div>
  );
};
