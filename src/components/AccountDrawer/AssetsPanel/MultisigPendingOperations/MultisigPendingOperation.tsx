import { type MultisigAccount } from "@amami/core";
import { type MultisigOperation } from "@amami/multisig";
import { Capsule } from "@amami/components";

import { MultisigDecodedOperations } from "./MultisigDecodedOperations";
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
    <section
      className="border-be border-gray-800 pbe-5 last:border-transparent"
      data-testid={"multisig-pending-operation-" + operation.id}
    >
      <div className="mbe-2 flex items-center justify-between gap-3">
        <h2 className="font-mono text-xs tracking-wide text-gray-400 uppercase">
          Pending #{operation.id}
        </h2>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-450">Approved</span>
          <Capsule
            className="rounded-md bg-gray-800 px-2 py-0.5 text-gray-300"
            data-testid="approved-approvals-count"
          >
            {approvedApprovals} of {threshold}
          </Capsule>
        </div>
      </div>
      <MultisigDecodedOperations rawMichelson={operation.rawActions} sender={sender} />

      <div className="mbs-2 flex flex-col">
        {signers.map(signer => (
          <MultisigSignerTile
            key={signer.pkh}
            operation={operation}
            pendingApprovals={pendingApprovals}
            sender={sender}
            signerAddress={signer}
          />
        ))}
      </div>
    </section>
  );
};
