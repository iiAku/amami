import { type Network, type RawPkh } from "@amami/tezos";
import { identity, pickBy } from "@amami/utils";

import { type TzktAlias } from "./types";
import { withRateLimit } from "./withRateLimit";

/** Query for a page of rewards, newest cycles first. */
type RewardsQuery = {
  limit: number;
  /** cycle (exclusive) to start from, used to load older cycles */
  cursor?: number;
  /** only fetch cycles below this one, i.e. completed cycles */
  maxCycle?: number;
};

export type RawTzktBakerRewards = {
  ownDelegatedBalance?: number;
  externalDelegatedBalance?: number;
  blockRewardsDelegated?: number;
  attestationRewardsDelegated?: number;
  dalAttestationRewardsDelegated?: number;
  vdfRevelationRewardsDelegated?: number;
  nonceRevelationRewardsDelegated?: number;
  blockFees?: number;
  doubleBakingRewards?: number;
  doubleConsensusRewards?: number;
  doubleBakingLostUnstaked?: number;
  doubleBakingLostExternalUnstaked?: number;
  doubleConsensusLostUnstaked?: number;
  doubleConsensusLostExternalUnstaked?: number;
  nonceRevelationLosses?: number;
};

/**
 * Subset of `/v1/rewards/delegators/{address}` we use.
 *
 * Delegation rewards are not paid by the protocol, the baker distributes them
 * with regular transactions, so TzKT only exposes the baker's cycle statistics
 * and the delegator's balance to estimate the delegator's share.
 */
export type RawTzktDelegatorRewards = {
  cycle: number;
  baker?: TzktAlias | null;
  delegatedBalance?: number;
  stakedBalance?: number;
  bakerRewards?: RawTzktBakerRewards | null;
};

/**
 * Subset of `/v1/rewards/stakers/{address}` we use. `rewards` is already
 * computed by TzKT and can be negative if the stake was slashed.
 */
export type RawTzktStakerRewards = {
  cycle: number;
  baker?: TzktAlias | null;
  finalStake?: number;
  rewards?: number;
};

/** Rewards earned by a single account in a single cycle, in mutez. */
export type RewardCycle = {
  cycle: number;
  baker?: TzktAlias | null;
  delegatedBalance: number;
  stakedBalance: number;
  /** delegation rewards before the baker fee */
  delegationRewards: number;
  /** delegation fee kept by the baker */
  delegationFee: number;
  /** expected delegation payout after the fee and the minimum delegation */
  delegationPayout: number;
  /** minimum delegated balance required to be paid */
  minDelegatedBalance: number;
  /** staking rewards accrued on the staked balance */
  stakingRewards: number;
  /** staking rewards before the baker's staking fee (edge) */
  stakingRewardsGross: number;
  /** staking fee kept by the baker */
  stakingFee: number;
};

// TzKT no longer exposes the delegator's rewards directly, only the baker's
// cycle statistics. The delegator's estimate is its share of the delegated
// stake over the rewards the protocol paid to the baker's liquid balance.
const DELEGATION_REWARD_FIELDS = [
  "blockRewardsDelegated",
  "attestationRewardsDelegated",
  "dalAttestationRewardsDelegated",
  "vdfRevelationRewardsDelegated",
  "nonceRevelationRewardsDelegated",
  "blockFees",
  "doubleBakingRewards",
  "doubleConsensusRewards",
] as const satisfies (keyof RawTzktBakerRewards)[];

const DELEGATION_LOSS_FIELDS = [
  "doubleBakingLostUnstaked",
  "doubleBakingLostExternalUnstaked",
  "doubleConsensusLostUnstaked",
  "doubleConsensusLostExternalUnstaked",
  "nonceRevelationLosses",
] as const satisfies (keyof RawTzktBakerRewards)[];

const sumFields = (
  bakerRewards: RawTzktBakerRewards,
  fields: readonly (keyof RawTzktBakerRewards)[]
) => fields.reduce((total, field) => total + (bakerRewards[field] ?? 0), 0);

export const getDelegationRewards = (reward: RawTzktDelegatorRewards): number => {
  const bakerRewards = reward.bakerRewards;
  const delegatedBalance = reward.delegatedBalance ?? 0;

  if (!bakerRewards || delegatedBalance === 0) {
    return 0;
  }

  const totalDelegated =
    (bakerRewards.ownDelegatedBalance ?? 0) + (bakerRewards.externalDelegatedBalance ?? 0);

  if (totalDelegated === 0) {
    return 0;
  }

  const rewards =
    sumFields(bakerRewards, DELEGATION_REWARD_FIELDS) -
    sumFields(bakerRewards, DELEGATION_LOSS_FIELDS);

  // Same operation order as tzkt.io: divide first (so the intermediate value
  // stays within the safe integer range) and floor the result.
  return Math.floor(rewards * (delegatedBalance / totalDelegated));
};

/**
 * Applies the baker's off-chain delegation parameters (from the Baking Bad
 * registry) to the estimated rewards, the same way tzkt.io does.
 */
export const getDelegationPayout = ({
  rewards,
  delegatedBalance,
  delegationFee,
  minDelegation,
}: {
  rewards: number;
  delegatedBalance: number;
  /** percentage kept by the baker, 0 to 1 */
  delegationFee: number;
  /** minimum delegated balance in tez */
  minDelegation: number;
}) => {
  const fee = Math.floor(rewards * delegationFee);
  const minDelegatedBalance = Math.round(minDelegation * 1_000_000);

  return {
    fee,
    minDelegatedBalance,
    payout: delegatedBalance >= minDelegatedBalance ? rewards - fee : 0,
  };
};

/**
 * Splits the received staking rewards into the gross amount and the fee kept
 * by the baker (edge), the same way tzkt.io does.
 */
export const getStakingFee = (received: number, edge: number) => {
  if (received <= 0 || edge <= 0 || edge >= 1) {
    return { fee: 0, gross: received };
  }

  const gross = Math.floor(received / (1 - edge));

  return { fee: gross - received, gross };
};

/**
 * Merges the delegation estimates and the staking rewards of the same account
 * into a single list of cycles, newest first.
 */
export const toRewardCycles = (
  delegatorRewards: RawTzktDelegatorRewards[],
  stakerRewards: RawTzktStakerRewards[]
): RewardCycle[] => {
  const byCycle = new Map<number, RewardCycle>();

  for (const reward of delegatorRewards) {
    byCycle.set(reward.cycle, {
      baker: reward.baker,
      cycle: reward.cycle,
      delegatedBalance: reward.delegatedBalance ?? 0,
      delegationFee: 0,
      delegationPayout: 0,
      delegationRewards: getDelegationRewards(reward),
      minDelegatedBalance: 0,
      stakedBalance: reward.stakedBalance ?? 0,
      stakingFee: 0,
      stakingRewards: 0,
      stakingRewardsGross: 0,
    });
  }

  for (const reward of stakerRewards) {
    const delegation = byCycle.get(reward.cycle);

    byCycle.set(reward.cycle, {
      baker: delegation?.baker ?? reward.baker,
      cycle: reward.cycle,
      delegatedBalance: delegation?.delegatedBalance ?? 0,
      delegationFee: delegation?.delegationFee ?? 0,
      delegationPayout: delegation?.delegationPayout ?? 0,
      delegationRewards: delegation?.delegationRewards ?? 0,
      minDelegatedBalance: delegation?.minDelegatedBalance ?? 0,
      // the stakers endpoint reports the end of cycle balance, which is more
      // precise than the snapshot exposed by the delegators endpoint
      stakedBalance: reward.finalStake || delegation?.stakedBalance || 0,
      stakingFee: 0,
      stakingRewards: reward.rewards ?? 0,
      stakingRewardsGross: reward.rewards ?? 0,
    });
  }

  return [...byCycle.values()].sort((a, b) => b.cycle - a.cycle);
};

/** Rewards the account actually expects to receive in the cycle. */
export const getRewardCycleTotal = (cycle: RewardCycle) =>
  cycle.delegationPayout + cycle.stakingRewards;

const getRewardsQuery = ({ limit, cursor, maxCycle }: RewardsQuery) =>
  pickBy(
    {
      limit: limit.toString(),
      "offset.cr": cursor?.toString(),
      "sort.desc": "cycle",
      "cycle.lt": maxCycle?.toString(),
    },
    identity
  );

export const getDelegatorRewards = async (
  address: RawPkh,
  network: Network,
  query: RewardsQuery
): Promise<RawTzktDelegatorRewards[]> =>
  withRateLimit(async () => {
    const params = new URLSearchParams(getRewardsQuery(query) as any);
    const response = await fetch(
      `${network.tzktApiUrl}/v1/rewards/delegators/${address}?${params}`
    );

    return response.json();
  });

export const getStakerRewards = async (
  address: RawPkh,
  network: Network,
  query: RewardsQuery
): Promise<RawTzktStakerRewards[]> =>
  withRateLimit(async () => {
    const params = new URLSearchParams(getRewardsQuery(query) as any);
    const response = await fetch(
      `${network.tzktApiUrl}/v1/rewards/stakers/${address}?${params}`
    );

    return response.json();
  });

/** Page of merged cycle rewards. */
export type RewardCyclesPage = {
  cycles: RewardCycle[];
  /** true when either source may still have older cycles */
  hasMore: boolean;
};

/**
 * Returns the rewards the account earned per cycle, mixing delegation and
 * staking rewards, newest first.
 */
export const getCycleRewards = async (
  address: RawPkh,
  network: Network,
  query: RewardsQuery
): Promise<RewardCyclesPage> => {
  const [delegatorRewards, stakerRewards] = await Promise.all([
    getDelegatorRewards(address, network, query),
    getStakerRewards(address, network, query),
  ]);
  const cycles = toRewardCycles(delegatorRewards, stakerRewards);

  return {
    cycles: cycles.slice(0, query.limit),
    // both endpoints are queried with the same cursor, so a full page in
    // either of them means there may be older cycles left
    hasMore:
      delegatorRewards.length >= query.limit || stakerRewards.length >= query.limit,
  };
};
