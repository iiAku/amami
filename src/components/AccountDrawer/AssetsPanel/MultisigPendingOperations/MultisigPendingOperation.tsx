import { type MultisigAccount } from "@amami/core";
import { type MultisigOperation } from "@amami/multisig";

import { MultisigDecodedOperations } from "./MultisigDecodedOperations";
import { MultisigPendingCard } from "./MultisigPendingCard";
import { MultisigSignerTile } from "./MultisigSignerTile";

export const MultisigPendingOperation = ({
  operation,
  sender,
}: {
  operation: MultisigOperation;
  sender: MultisigAccount;
}) => {
  const { signers, threshold } = sender;
  const pendingApprovals = Math.max(threshold - operation.approvals.length, 0);
  const approvedApprovals = Math.min(operation.approvals.length, threshold);
  return (
    <MultisigPendingCard
      countLabel={`${approvedApprovals} of ${threshold}`}
      id={operation.id}
      summary={<MultisigDecodedOperations rawMichelson={operation.rawActions} sender={sender} />}
    >
      {signers.map(signer => (
        <MultisigSignerTile
          key={signer.pkh}
          operation={operation}
          pendingApprovals={pendingApprovals}
          sender={sender}
          signerAddress={signer}
        />
      ))}
    </MultisigPendingCard>
  );
};
