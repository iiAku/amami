/* istanbul ignore file */
import { type TezosToolkit } from "@taquito/taquito";
import type { BatchWalletOperation } from "@taquito/taquito/dist/types/wallet/batch-operation";
import { CustomError } from "@amami/utils";

import { type EstimatedAccountOperations } from "./AccountOperations";
import { operationsToWalletParams } from "./helpers";

export const executeOperations = async (
  operations: EstimatedAccountOperations,
  tezosToolkit: TezosToolkit
): Promise<BatchWalletOperation> => {
  if (operations.type === "native_multisig") {
    throw new CustomError(
      "Native multisig operations require signatures from all participants"
    );
  }
  if (!operations.network || !operations.chainId) {
    throw new CustomError("Missing network details for this estimate. Please review the transaction again.");
  }

  const chainId = await tezosToolkit.rpc.getChainId();
  if (chainId !== operations.chainId) {
    throw new CustomError(
      "The network changed after this transaction was estimated. Please review and estimate it again."
    );
  }

  const params = operationsToWalletParams(operations);

  return tezosToolkit.wallet.batch(params).send();
};
