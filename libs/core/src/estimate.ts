import { type Network, makeToolkit } from "@amami/tezos";

import { type AccountOperations, type EstimatedAccountOperations } from "./AccountOperations";
import { estimateToEstimation } from "./estimateUtils";
import { operationsToBatchParams } from "./helpers";
import { estimateNativeMultisig } from "./nativeMultisig";

/**
 * Estimates (and simulates the execution of) the operations.
 *
 * @param operations - operations to be estimated with a particular transaction signer
 * @param network -
 * @returns operations with their estimated fees, gas and storage limits
 */
export const estimate = async (
  operations: AccountOperations,
  network: Network
): Promise<EstimatedAccountOperations> => {
  if (operations.type === "native_multisig") {
    return estimateNativeMultisig(operations, network);
  }

  const proof =
    operations.signer.type === "secret_key" ? operations.signer.proof : undefined;
  const tezosToolkit = await makeToolkit({
    type: "fake",
    signer: { pk: operations.signer.pk, address: operations.signer.address, proof },
    network,
  });
  const chainId = await tezosToolkit.rpc.getChainId();
  const batchParams = operationsToBatchParams(operations);
  const estimates = await tezosToolkit.estimate.batch(batchParams);

  let revealEstimate = undefined;
  // taquito automatically adds a reveal operation (sometimes)
  // if an account is not revealed yet
  if (estimates.length > batchParams.length) {
    revealEstimate = estimateToEstimation(estimates.shift()!);
  }

  return {
    ...operations,
    network,
    chainId,
    estimates: estimates.map(estimateToEstimation),
    revealEstimate,
  };
};
