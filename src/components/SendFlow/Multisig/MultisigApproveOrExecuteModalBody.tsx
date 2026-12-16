import { type ApproveOrExecute, type EstimatedAccountOperations, type MultisigAccount, getOperationSigner, totalFee } from "@amami/core";
import { Dialog } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";
import { prettyTezAmount } from "@amami/tezos";
import { capitalize } from "@amami/utils";

import { type PropsWithChildren } from "react";

import { MultisigDecodedOperations } from "../../AccountDrawer/AssetsPanel/MultisigPendingOperations/MultisigDecodedOperations";
import { AddressField } from "../AddressField";
import { DetailRow } from "../../DetailRow";
import { SignPageHeader } from "../SignPageHeader";

export const MultisigApproveOrExecuteModalBody = ({
  actionType,
  multisig,
  operation,
  operationId,
  rawActions,
  transactionCount,
  title,
  children,
}: PropsWithChildren<{
  actionType: ApproveOrExecute;
  multisig: MultisigAccount;
  operation: EstimatedAccountOperations;
  operationId: string;
  rawActions: string;
  transactionCount: number;
  title: string;
}>) => {
  const selectedNetwork = useSelectedNetwork();
  const network = operation.network ?? selectedNetwork;
  const signer = getOperationSigner(operation);

  return (
    <>
      <SignPageHeader
        mode="single"
        network={network}
        operationsType={operation.type}
        signer={signer}
        title={title}
      />
      <Dialog.Body className="flex-1 overflow-y-auto pe-2 min-block-0">
        <div className="mbs-2">
          <AddressField address={multisig.address} label="Multisig" />
        </div>

        <div className="mbs-5">
          <DetailRow
            data-testid="action"
            label="Action"
            value={<span className="font-mono">{capitalize(actionType)}</span>}
          />
          <DetailRow
            data-testid="operation-id"
            label="Operation ID"
            value={<span className="font-mono">{operationId}</span>}
          />
          <DetailRow
            data-testid="transaction-length"
            label="Transactions"
            value={<span className="font-mono">{transactionCount}</span>}
          />
          <DetailRow
            className="border-transparent"
            label="Fee"
            value={
              <span className="font-mono" data-testid="fee">
                {prettyTezAmount(totalFee(operation.estimates, operation.revealEstimate))}
              </span>
            }
          />
        </div>

        <div className="mbs-5">
          {signer && (
          <AddressField address={signer.address} label="Signer" />
        )}
        </div>

        <div className="mbs-5">
          <p className="mbe-1 font-mono text-xs text-gray-400">Proposed operations</p>
          <MultisigDecodedOperations rawMichelson={rawActions} sender={multisig} />
        </div>

        {children}
      </Dialog.Body>
    </>
  );
};
