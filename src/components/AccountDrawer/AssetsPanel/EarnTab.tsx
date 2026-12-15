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
  // Contract accounts (KT1), including contract multisigs, cannot stake at the
  // protocol level. Native tz4 multisig accounts are implicit and will take the
  // StakingPanel path once supported.
  const isUnsupportedStaking = section === "staking" && account.address.type === "contract";

  return (
    <div>
      <SectionToggle onChange={setSection} value={section} />
      <div className="pbs-5">
        {section === "delegation" ? (
          <DelegationPanel account={account} />
        ) : isUnsupportedStaking ? (
          <p
            className="rounded-lg bg-gray-800 p-4 text-sm text-gray-400"
            data-testid="contract-multisig-staking-message"
          >
            Contract-based multisig accounts are originated accounts (KT1) and cannot stake tez.
            Staking is only available to implicit accounts.
          </p>
        ) : (
          <StakingPanel account={account} />
        )}
      </div>
      {!isUnsupportedStaking && (
        <RewardsHistory className="mbs-8" account={account} isEnabled={isActive} section={section} />
      )}
    </div>
  );
};
