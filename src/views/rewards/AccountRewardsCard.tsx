import { Button, Card } from "@amami/components";
import { type Account } from "@amami/core";
import { useAccountDelegate } from "@amami/state";
import { useState } from "react";

import { AccountIdentity } from "../../components/AccountIdentity";
import { accountIconGradient } from "../../components/AccountTile/AccountTile";
import { AddressPill } from "../../components/AddressPill/AddressPill";
import { AccountRewards } from "../../components/Rewards/AccountRewards";
import { type RewardsSection } from "../../components/Rewards/types";
import { ChevronRightIcon } from "../../assets/icons";
import { useOnScreen } from "../../utils/useOnScreen";

/** Rows shown per list while no account filter is applied. */
const REWARDS_PREVIEW_SIZE = 4;

const AccountRewardsSection = ({
  account,
  isEnabled,
  isFiltered,
  onViewAll,
  section,
  title,
}: {
  account: Account;
  isEnabled: boolean;
  isFiltered: boolean;
  onViewAll: () => void;
  section: RewardsSection;
  title: string;
}) => (
  <div className="flex flex-col gap-3" data-testid={`rewards-${section}-section`}>
    <div className="mbs-4 flex items-center justify-between gap-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      <Button
        className="p-0!"
        data-testid={`view-all-${section}-${account.address.pkh}`}
        onClick={onViewAll}
        variant="CTAWithIcon"
      >
        <p className="me-1 text-sm">View All</p>
        <ChevronRightIcon className="stroke-inherit block-3.5 inline-3.5" />
      </Button>
    </div>
    <AccountRewards
      account={account}
      autoLoadMore={isFiltered}
      displayLimit={isFiltered ? undefined : REWARDS_PREVIEW_SIZE}
      isEnabled={isEnabled}
      section={section}
      showTotal={false}
    />
  </div>
);

/**
 * Rewards of a single account, grouped in the same card layout used by the
 * tokens and batch pages: gradient account header and a list body with the
 * delegation and staking rewards stacked in one column.
 *
 * The rewards queries are lazy: they start when the card enters the viewport.
 */
export const AccountRewardsCard = ({
  account,
  isFiltered,
  onViewAll,
}: {
  account: Account;
  isFiltered: boolean;
  onViewAll: (account: Account) => void;
}) => {
  const delegate = useAccountDelegate(account.address.pkh);
  const [isVisible, setIsVisible] = useState(false);
  const cardRef = useOnScreen<HTMLDivElement>({
    enabled: !isVisible,
    onIntersect: () => setIsVisible(true),
  });

  return (
    <Card.Root
      className="relative mbe-4 animate-content-in rounded-b-lg bg-gray-900"
      data-testid="account-rewards-card"
      ref={cardRef}
    >
      <div
        className="flex items-center rounded-t-lg px-7.5 min-block-19.5"
        data-testid="header"
        style={{
          background: accountIconGradient({
            left: "-10px",
            top: "-10px",
            account,
            radius: "100px",
            mainBackgroundColor: "var(--color-gray-800)",
          }),
        }}
      >
        <AccountIdentity account={account}>
          {delegate ? (
            <AddressPill address={delegate} />
          ) : (
            <p className="text-sm text-gray-450">Not delegated</p>
          )}
        </AccountIdentity>
      </div>
      {/* Each card scrolls horizontally on its own when there is not enough
          room, so the lists keep a readable width instead of shrinking. */}
      <div className="overflow-x-auto pbe-4">
        <div className="
          grid gap-6 px-7.5 min-inline-90
          xl:grid-cols-2
        ">
          <AccountRewardsSection
            account={account}
            isEnabled={isVisible}
            isFiltered={isFiltered}
            onViewAll={() => onViewAll(account)}
            section="delegation"
            title="Delegation"
          />
          <AccountRewardsSection
            account={account}
            isEnabled={isVisible}
            isFiltered={isFiltered}
            onViewAll={() => onViewAll(account)}
            section="staking"
            title="Staking"
          />
        </div>
      </div>
    </Card.Root>
  );
};
