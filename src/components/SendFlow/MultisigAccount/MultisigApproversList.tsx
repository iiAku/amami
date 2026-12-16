import { type RawPkh, parsePkh } from "@amami/tezos";

import { AddressTile } from "../../AddressTile/AddressTile";

export const MultisigApproversList = ({
  addresses,
  testIdPrefix = "approver",
}: {
  addresses: RawPkh[];
  testIdPrefix?: string;
}) => (
  <div className="mbe-3 flex flex-col gap-3" data-testid="approvers">
    {addresses.map(address => (
      <AddressTile
        key={address}
        address={parsePkh(address)}
        data-testid={`${testIdPrefix}-${address}`}
      />
    ))}
  </div>
);
