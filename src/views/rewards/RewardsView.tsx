import { NoItems } from "../../components/NoItems";
import { useAccountsFilter } from "../../components/useAccountsFilter";
import { AccountRewardsCard } from "./AccountRewardsCard";

export const RewardsView = () => {
  const { accountsFilter, filterByAccount, isFiltered, selectedAccounts } =
    useAccountsFilter({ exclusive: true });

  return (
    <div className="flex flex-col block-full">
      {accountsFilter}
      <div className="overflow-y-auto pe-6">
        {selectedAccounts.length === 0 ? (
          <NoItems
            description="Unhide an account to see its rewards..."
            size="lg"
            title="No rewards to show"
          />
        ) : (
          selectedAccounts.map(account => (
            <AccountRewardsCard
              account={account}
              isFiltered={isFiltered}
              key={account.address.pkh}
              onViewAll={filterByAccount}
            />
          ))
        )}
      </div>
    </div>
  );
};
