import { type Account } from "@amami/core";
import { REWARDS_PAGE_SIZE, useAccountRewards } from "@amami/data-polling";
import { useAccountDelegate } from "@amami/state";
import { type RewardCycle, getRewardCycleTotal } from "@amami/tzkt";
import { prettyTezAmount } from "@amami/tezos";
import { useMemo } from "react";

import { RewardCycleRow } from "./RewardCycleRow";
import { RewardsList } from "./RewardsList";
import { RewardsSkeleton } from "./RewardsSkeleton";
import { type RewardsSection } from "./types";
import { useOnScreen } from "../../utils/useOnScreen";

/** Filters the reward list to a single source, when one is selected. */
const filterCycles = (cycles: RewardCycle[], section?: RewardsSection) => {
  if (section === "delegation") {
    return cycles
      .filter(cycle => cycle.delegationRewards !== 0)
      .map(cycle => ({ ...cycle, stakingRewards: 0 }));
  }

  if (section === "staking") {
    return cycles
      .filter(cycle => cycle.stakingRewards !== 0)
      .map(cycle => ({ ...cycle, delegationPayout: 0, delegationRewards: 0 }));
  }

  return cycles;
};

/**
 * Rewards earned by a single account per cycle, with cursor based pagination.
 *
 * When a section is provided only the rewards of that source are shown.
 *
 * @param autoLoadMore - loads the next page when the end of the list enters
 *   the viewport (infinite scroll) instead of showing a "show more" button.
 */
export const AccountRewards = ({
  account,
  autoLoadMore = false,
  displayLimit,
  limit = REWARDS_PAGE_SIZE,
  section,
  showLoadMore = true,
  showTotal = true,
}: {
  account: Account;
  autoLoadMore?: boolean;
  /** amount of rows to show after filtering, defaults to all loaded rows */
  displayLimit?: number;
  limit?: number;
  section?: RewardsSection;
  /** hides the "show more" buttons, used in the account drawer */
  showLoadMore?: boolean;
  /** hides the total of the visible rows */
  showTotal?: boolean;
}) => {
  const delegate = useAccountDelegate(account.address.pkh);
  const { cycles, hasMoreCycles, isFirstLoad, isLoadingMoreCycles, loadMoreCycles } =
    useAccountRewards(account, { limit });

  const visibleCycles = useMemo(
    () => filterCycles(cycles, section).slice(0, displayLimit),
    [cycles, displayLimit, section]
  );
  const total = visibleCycles.reduce((sum, cycle) => sum + getRewardCycleTotal(cycle), 0);

  const sentinelRef = useOnScreen<HTMLDivElement>({
    enabled: autoLoadMore && hasMoreCycles && !isLoadingMoreCycles,
    onIntersect: () => void loadMoreCycles(),
  });

  if (isFirstLoad) {
    return <RewardsSkeleton />;
  }

  const emptyMessage = (() => {
    if (section === "delegation") {
      return delegate
        ? "Delegation rewards will appear here."
        : "Delegate to a baker to start earning rewards.";
    }

    if (section === "staking") {
      return "Stake to start earning rewards.";
    }

    return delegate
      ? "Rewards from delegation and staking will appear here."
      : "Delegate or stake to start earning rewards.";
  })();

  return (
    <>
      <RewardsList
        emptyMessage={emptyMessage}
        hasMore={showLoadMore && !autoLoadMore && hasMoreCycles}
        header={
          !autoLoadMore && showTotal && visibleCycles.length > 0
            ? `Total ${prettyTezAmount(total)}`
            : undefined
        }
        isLoadingMore={isLoadingMoreCycles}
        loadMore={loadMoreCycles}
        testId={section ? `cycle-rewards-${section}` : "cycle-rewards"}
      >
        {visibleCycles.map(reward => (
          <RewardCycleRow key={reward.cycle} reward={reward} section={section} />
        ))}
      </RewardsList>
      {autoLoadMore && hasMoreCycles && (
        <div aria-hidden="true" className="block-1" data-testid="rewards-sentinel" ref={sentinelRef} />
      )}
    </>
  );
};
