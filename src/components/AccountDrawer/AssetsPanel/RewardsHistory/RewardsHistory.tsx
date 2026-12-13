import { type Account } from "@amami/core";
import { cn } from "@amami/components";
import { type ComponentProps } from "react";

import { ViewAllLink } from "../ViewAllLink";
import { AccountRewards } from "../../../Rewards/AccountRewards";
import { type RewardsSection } from "../../../Rewards/types";
import { OperationTileContext } from "../../../OperationTile";

/** Amount of cycles shown in the account drawer. */
const REWARDS_HISTORY_SIZE = 5;

/**
 * Rewards summary shown in the Earn tab: the latest cycles of the selected
 * section with a link to the full rewards page.
 */
export const RewardsHistory = ({
  account,
  isEnabled,
  section,
  ...props
}: {
  account: Account;
  isEnabled: boolean;
  section?: RewardsSection;
} & ComponentProps<"div">) => (
  <div
    {...props}
    className={cn("flex flex-col gap-4", props.className)}
    data-testid="rewards-history"
  >
    <div className="flex items-center justify-between">
      <h2 className="text-sm font-semibold">Rewards</h2>
      <ViewAllLink owner={account.address.pkh} to="/rewards" />
    </div>
    <OperationTileContext.Provider
      value={{ mode: "drawer", selectedAddress: account.address }}
    >
      <AccountRewards
        account={account}
        displayLimit={REWARDS_HISTORY_SIZE}
        isEnabled={isEnabled}
        limit={REWARDS_HISTORY_SIZE}
        section={section}
      />
    </OperationTileContext.Provider>
  </div>
);
