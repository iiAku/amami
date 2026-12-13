/** A baker parameter value and the cycle from which it applies. */
export type BakerParameterHistoryEntry = {
  cycle: number;
  value: number;
};

/**
 * Subset of the Baking Bad baker story (`/v3/story/{address}`) we use.
 *
 * Baking Bad keeps the off-chain parameters of the bakers, which the Tezos
 * protocol and TzKT do not expose: the delegation fee and the minimum
 * delegated balance needed to receive payouts.
 */
export type BakerStory = {
  address: string;
  delegationFee?: BakerParameterHistoryEntry[];
  delegationMinBalance?: BakerParameterHistoryEntry[];
  stakingFee?: BakerParameterHistoryEntry[];
};

/** Off-chain parameters of a baker at a given cycle. */
export type BakerParameters = {
  /** percentage kept by the baker from delegation rewards (0 to 1) */
  delegationFee: number;
  /** minimum delegated balance, in tez, to receive delegation payouts */
  minDelegation: number;
  /** percentage kept by the baker from staking rewards, a.k.a. edge (0 to 1) */
  stakingFee: number;
};
