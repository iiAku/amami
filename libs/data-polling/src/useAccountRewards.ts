import { getBakerParametersAtCycle, getBakerStory } from "@amami/baking-bad";
import { type Account } from "@amami/core";
import { useCurrentCycle, useSelectedNetwork } from "@amami/state";
import {
  type RewardCycle,
  getCycleRewards,
  getDelegationPayout,
  getStakingFee,
} from "@amami/tzkt";
import { useInfiniteQuery, useQueries } from "@tanstack/react-query";
import { useMemo } from "react";

import { useReactQueryErrorHandler } from "./useReactQueryErrorHandler";

export const REWARDS_PAGE_SIZE = 10;

// Rewards only change once per cycle (~3 days), so there is no point in polling
// like the operations list does. This keeps the loaded pages fresh enough while
// avoiding a full refetch of every page on every block.
const REWARDS_STALE_TIME = 5 * 60 * 1000;

// Baker parameters change rarely, so one request per baker and session is
// enough.
const BAKER_STORY_STALE_TIME = 24 * 60 * 60 * 1000;

type AccountRewardsOptions = {
  /** amount of cycles to load per page */
  limit?: number;
  isEnabled?: boolean;
};

export type AccountRewardsResult = {
  cycles: RewardCycle[];
  isFirstLoad: boolean;
  hasMoreCycles: boolean;
  isLoadingMoreCycles: boolean;
  loadMoreCycles: () => Promise<unknown>;
};

/**
 * Hook to fetch the rewards earned by an account per cycle, newest first.
 *
 * It merges the delegation estimate from TzKT with the staking rewards and
 * then applies the baker's off-chain parameters (delegation fee and minimum
 * delegation) from the Baking Bad registry, so the payout matches tzkt.io.
 *
 * Only completed cycles are fetched (`cycle < current cycle`), which is also
 * what keeps the reward numbers final.
 *
 * Pagination is cursor based (older cycles), so new rewards arriving while the
 * list is open never shift the loaded pages.
 */
export const useAccountRewards = (
  account: Account,
  { limit = REWARDS_PAGE_SIZE, isEnabled = true }: AccountRewardsOptions = {}
): AccountRewardsResult => {
  const network = useSelectedNetwork();
  const currentCycle = useCurrentCycle();
  const pkh = account.address.pkh;
  const handleError = useReactQueryErrorHandler();

  const cyclesQuery = useInfiniteQuery({
    queryKey: ["rewards", "cycles", network.name, pkh, limit, currentCycle],
    queryFn: ({ pageParam }) =>
      getCycleRewards(pkh, network, {
        cursor: pageParam as number | undefined,
        limit,
        maxCycle: currentCycle,
      }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: lastPage =>
      lastPage.hasMore ? lastPage.cycles[lastPage.cycles.length - 1].cycle : null,
    // every cycle is kept, like tzkt.io does: cycles with 0 rewards still show
    // the delegated/staked balance and the baker parameters, which explains
    // why nothing was paid
    select: ({ pages }) => pages.flatMap(page => page.cycles),
    enabled: isEnabled,
    retry: 2,
    staleTime: REWARDS_STALE_TIME,
    refetchOnWindowFocus: false,
    notifyOnChangeProps: ["data", "error", "hasNextPage", "isFetchingNextPage", "isLoading"],
  });

  const cyclesData = useMemo(() => cyclesQuery.data ?? [], [cyclesQuery.data]);
  const bakerAddresses = useMemo(
    () => [
      ...new Set(
        cyclesData
          .map(cycle => cycle.baker?.address)
          .filter((address): address is string => address !== undefined)
      ),
    ],
    [cyclesData]
  );

  const { isLoading: areStoriesLoading, stories } = useQueries({
    queries: bakerAddresses.map(address => ({
      queryKey: ["bakerStory", address],
      queryFn: () => getBakerStory(address),
      enabled: isEnabled,
      staleTime: BAKER_STORY_STALE_TIME,
      retry: 2,
      refetchOnWindowFocus: false,
    })),
    combine: results => ({
      isLoading: results.some(result => result.isLoading),
      stories: results.map(result => result.data ?? null),
    }),
  });

  const cycles = useMemo(() => {
    const storyByAddress = new Map(bakerAddresses.map((address, i) => [address, stories[i]]));

    return cyclesData.map(cycle => {
      const story = cycle.baker ? storyByAddress.get(cycle.baker.address) ?? null : null;
      const {
        delegationFee,
        minDelegation,
        stakingFee: stakingEdge,
      } = getBakerParametersAtCycle(story, cycle.cycle);
      const { fee, minDelegatedBalance, payout } = getDelegationPayout({
        delegatedBalance: cycle.delegatedBalance,
        delegationFee,
        minDelegation,
        rewards: cycle.delegationRewards,
      });
      const { fee: stakingFee, gross: stakingRewardsGross } = getStakingFee(
        cycle.stakingRewards,
        stakingEdge
      );

      return {
        ...cycle,
        delegationFee: fee,
        delegationPayout: payout,
        minDelegatedBalance,
        stakingFee,
        stakingRewardsGross,
      };
    });
  }, [bakerAddresses, cyclesData, stories]);

  handleError(cyclesQuery.error);

  return {
    cycles,
    hasMoreCycles: cyclesQuery.hasNextPage,
    isFirstLoad: cyclesQuery.isLoading || (cyclesData.length > 0 && areStoriesLoading),
    isLoadingMoreCycles: cyclesQuery.isFetchingNextPage,
    loadMoreCycles: cyclesQuery.fetchNextPage,
  };
};
