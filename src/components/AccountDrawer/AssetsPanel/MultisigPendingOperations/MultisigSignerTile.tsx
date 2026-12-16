import { useDynamicModalActions } from "@amami/components";
import {
  type MultisigAccount,
  estimate,
  makeAccountOperations,
  makeMultisigApproveOrExecuteOperation,
} from "@amami/core";
import { type MultisigOperation, parseRawMichelson } from "@amami/multisig";
import { useAsyncActionHandler, useGetImplicitAccountSafe, useSelectedNetwork } from "@amami/state";
import { type ImplicitAddress } from "@amami/tezos";
import { CustomError } from "@amami/utils";

import { MultisigActionButton, type MultisigSignerState } from "./MultisigActionButton";
import { MultisigParticipantRow } from "./MultisigParticipantRow";
import { SignPage } from "../../../SendFlow/Multisig/SignPage";

export const MultisigSignerTile = ({
  pendingApprovals,
  sender,
  operation,
  signerAddress,
}: {
  signerAddress: ImplicitAddress;
  pendingApprovals: number;
  operation: MultisigOperation;
  sender: MultisigAccount;
}) => {
  const getImplicitAccount = useGetImplicitAccountSafe();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const { openWith } = useDynamicModalActions();
  const network = useSelectedNetwork();

  const signer = getImplicitAccount(signerAddress.pkh);
  const operationIsExecutable = pendingApprovals === 0;

  const approveOrExecute = () =>
    handleAsyncAction(async () => {
      if (!signer) {
        throw new CustomError("Can't approve or execute with an account you don't own");
      }

      const actionType = operationIsExecutable ? "execute" : "approve";
      const approveOrExecute = makeAccountOperations(signer, signer, [
        makeMultisigApproveOrExecuteOperation(sender.address, actionType, operation.id),
      ]);
      const estimatedOperations = await estimate(approveOrExecute, network);

      let transactionCount;
      try {
        transactionCount = parseRawMichelson(operation.rawActions, sender).length;
      } catch {
        transactionCount = 1;
      }

      return openWith(
        <SignPage
          actionType={actionType}
          multisig={sender}
          operation={estimatedOperations}
          operationId={operation.id}
          rawActions={operation.rawActions}
          signer={signer}
          transactionCount={transactionCount}
        />,
        { size: "md" }
      );
    });

  const signerState = getMultisigSignerState({
    approvals: operation.approvals,
    signerAddress,
    operationIsExecutable,
    signerAccount: signer,
  });

  return (
    <MultisigParticipantRow address={signerAddress}>
      <MultisigActionButton
        approveOrExecute={approveOrExecute}
        data-testid="multisig-signer-button"
        isLoading={isLoading}
        signerState={signerState}
      />
    </MultisigParticipantRow>
  );
};

const getMultisigSignerState = ({
  signerAccount,
  operationIsExecutable,
  approvals,
  signerAddress: signer,
}: {
  signerAccount?: { address: ImplicitAddress };
  operationIsExecutable: boolean;
  approvals: ImplicitAddress[];
  signerAddress: ImplicitAddress;
}): MultisigSignerState => {
  const approvedBySigner = !!approvals.find(approver => approver.pkh === signer.pkh);

  if (!signerAccount) {
    return approvedBySigner ? "approved" : "awaitingApprovalByExternalSigner";
  }

  if (approvedBySigner && !operationIsExecutable) {
    return "approved";
  }

  return operationIsExecutable ? "executable" : "approvable";
};
