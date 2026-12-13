import { type RewardCycle, getRewardCycleTotal } from "@amami/tzkt";
import { prettyTezAmount } from "@amami/tezos";

import { cn } from "@amami/components";

import { RewardRow } from "./RewardRow";
import { type RewardsSection } from "./types";
import { BakerIcon, LockIcon } from "../../assets/icons";

const RewardIcon = ({ section }: { section?: RewardsSection }) => {
  const className = "block-5 inline-5";
  const stroke = "var(--color-gray-400)";

  if (section === "staking") {
    return <LockIcon className={className} stroke={stroke} />;
  }

  return (
    <BakerIcon className={className} data-testid={undefined} stroke={stroke} />
  );
};

const getDetails = (reward: RewardCycle, section?: RewardsSection) => {
  if (section === "delegation") {
    if (reward.delegatedBalance === 0 && reward.delegationRewards === 0) {
      return undefined;
    }

    const delegated = `Delegated ${prettyTezAmount(reward.delegatedBalance)}`;
    const fee = `fee ${prettyTezAmount(reward.delegationFee)}`;

    return reward.delegatedBalance < reward.minDelegatedBalance
      ? `${delegated} · ${fee} · below min ${prettyTezAmount(reward.minDelegatedBalance)}`
      : `${delegated} · ${fee}`;
  }

  if (section === "staking") {
    if (reward.stakingRewards === 0 && reward.stakedBalance === 0) {
      return undefined;
    }

    return `Staked ${prettyTezAmount(reward.stakedBalance)} · fee ${prettyTezAmount(
      reward.stakingFee
    )}`;
  }

  if (reward.delegationPayout !== 0 && reward.stakingRewards !== 0) {
    return `Delegation ${prettyTezAmount(reward.delegationPayout)} · Staking ${prettyTezAmount(
      reward.stakingRewards
    )}`;
  }

  return undefined;
};

/**
 * Row with the rewards the account earned in a cycle. Negative totals happen
 * when the staked balance got slashed.
 */
export const RewardCycleRow = ({
  reward,
  section,
}: {
  reward: RewardCycle;
  section?: RewardsSection;
}) => {
  const total = getRewardCycleTotal(reward);
  const isNegative = total < 0;
  const details = getDetails(reward, section);

  return (
    <RewardRow
      icon={<RewardIcon section={section} />}
      testId={`reward-cycle-${reward.cycle}`}
    >
      <div className="
        flex flex-1 items-center justify-between gap-3 min-inline-0
      ">
        <div className="flex flex-col min-inline-0">
          <p className="text-sm text-gray-300">Cycle {reward.cycle}</p>
          {details && <p className="truncate text-xs text-gray-450">{details}</p>}
        </div>
        <p
          className={cn(
            "shrink-0 font-mono text-sm",
            isNegative ? "text-orange-light" : "text-green-light"
          )}
        >
          {isNegative ? "" : "+"}
          {prettyTezAmount(total)}
        </p>
      </div>
    </RewardRow>
  );
};
