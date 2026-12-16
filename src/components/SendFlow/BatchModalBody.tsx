import { type EstimatedAccountOperations, type Operation, getOperationSigner, totalFee } from "@amami/core";
import { Dialog } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";
import { prettyTezAmount } from "@amami/tezos";

import { type PropsWithChildren } from "react";

import { BatchOperationList } from "../OperationDetails/BatchOperationList";
import { AddressField } from "./AddressField";
import { DetailRow } from "../DetailRow";
import { SignPageHeader } from "./SignPageHeader";

export const BatchModalBody = ({
  title,
  operation,
  transactionCount,
  displayOperations,
  children,
}: PropsWithChildren<{
  title: string;
  operation: EstimatedAccountOperations;
  transactionCount: number;
  displayOperations?: Operation[];
}>) => {
  const selectedNetwork = useSelectedNetwork();
  const network = operation.network ?? selectedNetwork;

  return (
    <>
      <SignPageHeader
        mode="batch"
        network={network}
        operationsType={operation.type}
        signer={getOperationSigner(operation)}
        title={title}
      />
      <Dialog.Body className="flex-1 overflow-y-auto pe-2 min-block-0">
        <div className="mbs-2 flex flex-col gap-3">
          <AddressField address={operation.sender.address} label="From" />
          {operation.type === "proposal" && (
            <AddressField address={operation.signer.address} label="Signer" />
          )}
        </div>

        <div className="mbs-5">
          <DetailRow
            label="Transactions"
            value={
              <span className="font-mono" data-testid="transaction-length">
                {transactionCount}
              </span>
            }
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

        {displayOperations?.length ? (
          <div className="mbs-5">
            <p className="mbe-1 font-mono text-xs text-gray-400">Operations</p>
            <BatchOperationList operations={displayOperations} />
          </div>
        ) : null}

        {children}
      </Dialog.Body>
    </>
  );
};
