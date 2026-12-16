import { type Estimation } from "@amami/tezos";
import { type Estimate } from "@taquito/taquito";

export const estimateToEstimation = (estimate: Estimate): Estimation => ({
  storageLimit: estimate.storageLimit,
  gasLimit: estimate.gasLimit,
  // The way Taquito works we need to take the max of suggestedFeeMutez and totalCost
  // because the suggestedFeeMutez does not include the storage & execution cost
  // and in these cases totalCost is the one to go with (so for contract calls)
  // though totalCost doesn't work well for simple tez transfers and suggestedFeeMutez is more accurate
  fee: Math.max(estimate.suggestedFeeMutez, estimate.totalCost),
});
