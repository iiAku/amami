import { type Account } from "@amami/core";
import { useVisibleAccounts } from "@amami/state";
import { Button, Menu } from "@amami/components";

import { differenceBy } from "@amami/utils";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";

import { AccountListDisplay } from "./AccountSelector/AccountListDisplay";
import { AddressPill } from "./AddressPill/AddressPill";
import { ChevronDownIcon } from "../assets/icons";

/**
 * Normalizes a selection: a single account in exclusive mode, and no selection
 * at all when every visible account is selected (the result is the same).
 */
const normalizeSelection = (
  accounts: Account[],
  visibleAccounts: Account[],
  exclusive: boolean
) => {
  if (exclusive) {
    return accounts.slice(0, 1);
  }

  return accounts.length === visibleAccounts.length ? [] : accounts;
};

export const useAccountsFilter = ({ exclusive = false }: { exclusive?: boolean } = {}) => {
  const visibleAccounts = useVisibleAccounts();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedAddresses = searchParams.getAll("accounts");
  const initialSelection = normalizeSelection(
    visibleAccounts.filter(acc => selectedAddresses.includes(acc.address.pkh)),
    visibleAccounts,
    exclusive
  );
  const [isEmpty, setIsEmpty] = useState(initialSelection.length === 0);
  const [selectedAccounts, setSelectedAccounts] = useState<Account[]>(initialSelection);
  const selectableAccounts = differenceBy(
    visibleAccounts,
    selectedAccounts,
    acc => acc.address.pkh
  );
  const alreadySelectedAll = selectedAccounts.length === visibleAccounts.length;

  useEffect(() => {
    setSelectedAccounts(previous => {
      const next = previous.filter(account =>
        visibleAccounts.some(visible => visible.address.pkh === account.address.pkh)
      );
      const normalized = normalizeSelection(next, visibleAccounts, exclusive);

      return normalized.length === previous.length ? previous : normalized;
    });
  }, [exclusive, visibleAccounts]);

  useEffect(() => {
    if (selectedAccounts.length === 0) {
      setIsEmpty(true);
    }
  }, [selectedAccounts.length]);

  useEffect(() => {
    setSearchParams(searchParams => ({
      ...searchParams,
      accounts: selectedAccounts.map(acc => acc.address.pkh),
    }));
  }, [selectedAccounts, setSearchParams]);

  const selectAccounts = useCallback(
    (update: (accounts: Account[]) => Account[]) => {
      const normalized = normalizeSelection(
        update(selectedAccounts),
        visibleAccounts,
        exclusive
      );
      setSelectedAccounts(normalized);
      setIsEmpty(normalized.length === 0);
    },
    [exclusive, selectedAccounts, visibleAccounts]
  );

  // Selects a single account as the filter (used by the "View All" links).
  const filterByAccount = useCallback(
    (account: Account) => {
      setIsEmpty(false);
      setSelectedAccounts([account]);
    },
    [setIsEmpty, setSelectedAccounts]
  );

  return {
    selectedAccounts: isEmpty ? visibleAccounts : selectedAccounts,
    accountsFilter: (
      <div className="flex items-center justify-center">
        <div className="self-start">
          <Menu.Root closeOnSelect={exclusive}>
            <Menu.Trigger asChild>
              <Button
                className="
                  my-4 bg-transparent! ps-0 font-normal! max-block-6.5
                  hover:bg-none
                  active:bg-none
                "
                data-testid="account-filter"

                disabled={alreadySelectedAll}
                variant="ghost"
              >
                Filter by Account
                <ChevronDownIcon />
              </Button>
            </Menu.Trigger>
            <AccountListDisplay
              accounts={selectableAccounts}
              onSelect={account =>
                selectAccounts(accounts =>
                  exclusive ? [account] : [...accounts, account]
                )
              }
            />
          </Menu.Root>
        </div>
        <div className="flex flex-wrap gap-2 inline-full">
          {selectedAccounts.map(account => (
            <AddressPill
              key={account.address.pkh}
              address={account.address}
              data-testid="account-pill"
              onRemove={() =>
                selectAccounts(accounts =>
                  accounts.filter(acc => acc.address.pkh !== account.address.pkh)
                )
              }
            />
          ))}
        </div>
      </div>
    ),
    isFiltered: !isEmpty,
    filterByAccount,
  };
};
