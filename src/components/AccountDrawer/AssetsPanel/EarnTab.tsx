import { useTabsValue } from "@amami/components";
import { type Account } from "@amami/core";
import { useState } from "react";

import { DelegationPanel } from "./EarnTabSections/DelegationPanel";
import { StakingPanel } from "./EarnTabSections/StakingPanel";
import { RewardsHistory } from "./RewardsHistory/RewardsHistory";
import { SectionToggle } from "../../Rewards/SectionToggle";
import { type RewardsSection } from "../../Rewards/types";

/**
 * Earn tab of the account drawer: delegation and staking are switched with a
 * full width toggle and the rewards history is shared below both of them.
 *
 * The rewards queries are only enabled while this tab is the active one, since
 * every tab content stays mounted in the drawer.
 */
export const EarnTab = ({ account }: { account: Account }) => {
  const [section, setSection] = useState<RewardsSection>("delegation");
  const isActive = useTabsValue() === "earn";

  return (
    <div>
      <SectionToggle onChange={setSection} value={section} />
      <div className="pbs-5">
        {section === "delegation" ? (
          <DelegationPanel account={account} />
        ) : (
          <StakingPanel account={account} />
        )}
      </div>
      <RewardsHistory className="mbs-8" account={account} isEnabled={isActive} section={section} />
    </div>
  );
};
