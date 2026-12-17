import { Button, cn, useDynamicModalActions } from "@amami/components";
import {
  type Account,
  type AccountOperations,
  type Operation,
  estimate,
  operationsToBatchParams,
} from "@amami/core";
import {
  useAsyncActionHandler,
  useClearBatch,
  useRemoveBatchItem,
  useSelectedNetwork,
} from "@amami/state";
import { TEZ } from "@amami/tezos";
import { CustomError } from "@amami/utils";

import type { OperationContentsAndResult } from "@taquito/rpc";
import { TezosOperationError } from "@taquito/taquito";
import { useEffect, useRef, useState } from "react";

import { OperationEstimationStatus } from "./OperationEstimationStatus";
import { AccountIdentity } from "../../components/AccountIdentity";
import { accountIconGradient } from "../../components/AccountTile/AccountTile";
import { ConfirmationModal } from "../../components/ConfirmationModal";
import { OperationRecipient } from "../../components/OperationDetails/OperationRecipient";
import { OperationView } from "../../components/OperationDetails/OperationView";
import { SignPage } from "../../components/SendFlow/Batch/SignPage";
import {
  NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT,
  useNativeMultisigNeedsProof,
  useNativeMultisigRevealGuard,
} from "../../components/SendFlow/Multisig/useNativeMultisigRevealGuard";
import { headerText } from "../../components/SendFlow/SignPageHeader";

const BATCH_CHANGED_ERROR =
  "The batch changed while it was being estimated. Please review it and try again.";

const RightHeader = ({
  operations: accountOperations,
  onSubmit,
  isLoading,
}: {
  operations: AccountOperations;
  onSubmit: () => Promise<void>;
  isLoading: boolean;
}) => {
  const { type: operationsType, sender, operations } = accountOperations;
  const { openWith } = useDynamicModalActions();
  const nativeNeedsProof = useNativeMultisigNeedsProof(sender);

  return (
    <div className="flex items-center gap-4" data-testid="right-header">
      <p className="text-sm text-gray-400">
        {`${operations.length} transaction${operations.length === 1 ? "" : "s"}`}
      </p>
      <Button
        disabled={nativeNeedsProof}
        loading={isLoading}
        onClick={onSubmit}
        title={nativeNeedsProof ? NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT : undefined}
        variant="primary"
      >
        {headerText(operationsType, "batch")}
      </Button>
      <Button
        className="
          text-sm font-normal! text-gray-400 transition-colors
          hover:text-orange
        "
        data-testid="remove-batch"
        disabled={isLoading}
        onClick={() =>
          openWith(<ClearBatchConfirmationModal sender={sender} />, {
            size: "sm",
          })
        }
        variant="plain"
      >
        Delete all
      </Button>
    </div>
  );
};

const prettyOperationType = (operation: Operation) => {
  switch (operation.type) {
    case "fa1.2":
    case "fa2":
      return "Token Transfer";
    case "undelegation":
    case "delegation":
      return "Delegation";
    case "tez":
      return `${TEZ} Transfer`;
    case "stake":
      return "Stake";
    case "unstake":
      return "Unstake";
    case "finalize_unstake":
      return "Finalize Unstake";
    case "contract_origination":
    case "contract_call":
      throw new CustomError(`${operation.type} is not supported yet`);
  }
};

const ClearBatchConfirmationModal = ({ sender }: { sender: Account }) => {
  const clearBatch = useClearBatch();

  return (
    <ConfirmationModal
      buttonLabel="Delete Batch"
      description="Are you sure you want to remove all transactions from the batch?"
      onSubmit={() => clearBatch(sender)}
      title="Delete Batch"
    />
  );
};

const SUCCESSFUL_ESTIMATION_RESULT = {
  metadata: { operation_result: { status: "applied" } },
} as OperationContentsAndResult;

export const BatchView = ({ operations: accountOperations }: { operations: AccountOperations }) => {
  const { operations, sender } = accountOperations;
  const showFooter = operations.length > 9;

  const removeItem = useRemoveBatchItem();
  const { openWith } = useDynamicModalActions();
  const { canOperate } = useNativeMultisigRevealGuard();
  const network = useSelectedNetwork();
  const [estimation, setEstimation] = useState<{
    operations: Operation[];
    results: OperationContentsAndResult[];
  }>({ operations, results: [] });

  // if we change operations list anyhow the estimation statuses become irrelevant
  const operationsEstimationResults =
    estimation.operations === operations ? estimation.results : [];

  const setOperationsEstimationResults = (results: OperationContentsAndResult[]) =>
    setEstimation({ operations, results });

  const { isLoading, handleAsyncAction } = useAsyncActionHandler();

  const latestOperations = useRef(operations);
  latestOperations.current = operations;

  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;

    return () => {
      isMounted.current = false;
    };
  }, []);

  const openBatchSignPage = () =>
    handleAsyncAction(async () => {
      if (!(await canOperate(sender))) {
        return;
      }
      const operationsAtStart = operations;

      // clean statuses until we have actual estimation results
      setOperationsEstimationResults([]);

      try {
        const estimatedOperations = await estimate(accountOperations, network);

        if (!isMounted.current || latestOperations.current !== operationsAtStart) {
          throw new CustomError(BATCH_CHANGED_ERROR);
        }

        // if the estimation succeeds we set all operations' statuses to successful
        setOperationsEstimationResults(
          operationsAtStart.map(_ => SUCCESSFUL_ESTIMATION_RESULT)
        );

        return openWith(<SignPage initialOperations={estimatedOperations} />, { size: "md" });
      } catch (error: any) {
        if (!isMounted.current || latestOperations.current !== operationsAtStart) {
          throw new CustomError(BATCH_CHANGED_ERROR);
        }

        // This exception contains per-operation info on its estimation status and errors if any
        // It's thrown if there were any errors during the estimation
        if (error instanceof TezosOperationError) {
          const operationStatuses = error.operationsWithResults;

          // on the first account operation taquito inserts
          // a reveal operation to the beginning of the batch
          // to keep the mapping correct we need to
          // remove it from the statuses array
          if (operationStatuses.length > operationsToBatchParams(accountOperations).length) {
            operationStatuses.shift();
          }
          setOperationsEstimationResults(operationStatuses);
        }
        throw error;
      }
    });

  const actionsBlock = (
    <RightHeader
      isLoading={isLoading}
      onSubmit={openBatchSignPage}
      operations={accountOperations}
    />
  );

  return (
    <div className="mbe-4 inline-full" data-testid={`batch-table-${sender.address.pkh}`}>
      <div
        className="flex items-center rounded-t-lg px-4 py-4"
        data-testid="header"
        style={{
          background: accountIconGradient({
            top: "-10px",
            left: "-10px",
            account: sender,
            radius: "100px",
            opacity: "40",
            mainBackgroundColor: "var(--color-gray-800)",
          }),
        }}
      >
        <AccountIdentity account={sender}>{actionsBlock}</AccountIdentity>
      </div>
      <div
        className={cn("flex flex-col bg-gray-900 px-4", !showFooter && `
          rounded-b-lg
        `)}
      >
        {operations.map((operation, index) => {
          const estimationResult = operationsEstimationResults.at(index);
          const isLast = index === operations.length - 1;

          return (
            <div
              className={cn(
                "flex items-center justify-between gap-4 py-4",
                !isLast && "border-be border-gray-800"
              )}
              data-testid="operation"
              key={index}
            >
              <div className="
                flex flex-1 flex-wrap items-center gap-x-3 gap-y-1.5
                min-inline-0
              ">
                <OperationView operation={operation} />
                <div className="flex items-center min-inline-0">
                  <OperationRecipient operation={operation} />
                </div>
                <p className="text-xs text-gray-450">{prettyOperationType(operation)}</p>
                <OperationEstimationStatus estimationResult={estimationResult} />
              </div>

              <Button
                className="
                  shrink-0 text-xs font-normal! text-gray-450 transition-colors
                  hover:text-orange
                "
                disabled={isLoading}
                onClick={() => removeItem(sender, index)}
                variant="plain"
              >
                Delete
              </Button>
            </div>
          );
        })}
      </div>
      {showFooter && (
        <div
          className="flex justify-end rounded-b-lg bg-gray-800 px-4 py-4"
          data-testid="footer"
        >
          {actionsBlock}
        </div>
      )}
    </div>
  );
};
