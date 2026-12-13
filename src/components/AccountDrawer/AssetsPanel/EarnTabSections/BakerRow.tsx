import { type ReactNode } from "react";
import { type TzktAlias } from "@amami/tzkt";

import { AddressPill } from "../../../AddressPill/AddressPill";
import { DetailRow } from "../../../DetailRow";

/** Current baker row shared by the delegation and staking panels. */
export const BakerRow = ({
  baker,
  className,
  children,
}: {
  baker?: TzktAlias | null;
  className?: string;
  children?: ReactNode;
}) => (
  <DetailRow
    className={className}
    label="Baker:"
    value={
      <>
        {baker ? (
          <AddressPill address={baker} data-testid="current-baker" />
        ) : (
          <p className="text-sm text-gray-450">--</p>
        )}
        {children}
      </>
    }
  />
);
