import {
  type NativeMultisigAccount,
  type NativeMultisigPendingOperation,
  totalFee,
} from "@amami/core";
import { prettyTezAmount } from "@amami/tezos";

import { BatchOperationList } from "../../OperationDetails/BatchOperationList";
import { DetailRow } from "../../DetailRow";
import { AddressField } from "../AddressField";

export const NativeMultisigProposalSummary = ({
  account,
  isExpired,
  proposal,
}: {
  account: NativeMultisigAccount;
  isExpired: boolean;
  proposal: NativeMultisigPendingOperation;
}) => (
  <>
    <AddressField address={account.address} label="Multisig" pkhVisibleChars={10} />

    <div className="mbs-5">
      <DetailRow
        data-testid="native-request-id"
        label="Request ID"
        value={<span className="font-mono">{proposal.id}</span>}
      />
      <DetailRow
        className="border-transparent"
        label="Fee"
        value={
          <span className="font-mono" data-testid="fee">
            {prettyTezAmount(totalFee(proposal.estimates, proposal.revealEstimate))}
          </span>
        }
      />
      {isExpired && (
        <p className="
          mbs-2 rounded-md bg-orange/10 p-3 text-sm text-orange-light
        ">
          This request has expired. Create a new signing request to continue.
        </p>
      )}
    </div>

    <div className="mbs-5">
      <p className="mbe-1 font-mono text-xs text-gray-400">Operations</p>
      <BatchOperationList operations={proposal.operations} pkhDisplayLength={13} />
    </div>
  </>
);
