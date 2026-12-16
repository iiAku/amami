import { type ImplicitAddress, formatPkh } from "@amami/tezos";
import { useAddressKind } from "@amami/components";

import { type ReactNode } from "react";

import { AddressTileIcon } from "../../../AddressTile/AddressTileIcon";

export const MultisigParticipantRow = ({
  address,
  children,
  pkhVisibleChars = 5,
}: {
  address: ImplicitAddress;
  children: ReactNode;
  pkhVisibleChars?: number;
}) => {
  const addressKind = useAddressKind(address);

  return (
    <div className="
      flex items-center justify-between gap-3 border-bs border-gray-800 py-2.5
      first:border-transparent
    ">
      <div className="flex items-center min-inline-0">
        <AddressTileIcon addressKind={addressKind} size="sm" />
        <div className="ms-2.5 min-inline-0">
          {addressKind.label && (
            <h2 className="truncate text-sm font-semibold">{addressKind.label}</h2>
          )}
          <p className="font-mono text-xs text-gray-450" title={addressKind.pkh}>
            {formatPkh(addressKind.pkh, pkhVisibleChars)}
          </p>
        </div>
      </div>
      {children}
    </div>
  );
};
