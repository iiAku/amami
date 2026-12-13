import { type Account } from "@amami/core";
import { useVisibleAccounts } from "@amami/state";
import { Button, Menu } from "@amami/components";

import { differenceBy } from "@amami/utils";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";

import { AccountListDisplay } from "./AccountSelector/AccountListDisplay";
import { AddressPill } from "./AddressPill/AddressPill";
import { ChevronDownIcon } from "../assets/icons";

export const useAccountsFilter = ({ exclusive = false }: { exclusive?: boolean } = {}) => {
  const visibleAccounts = useVisibleAccounts();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedAddresses = searchParams.getAll("accounts");
  const [isEmpty, setIsEmpty] = useState(selectedAddresses.length === 0);
  const [selectedAccounts, setSelectedAccounts] = useState<Account[]>(() => {
    const fromUrl = visibleAccounts.filter(acc => selectedAddresses.includes(acc.address.pkh));

    return exclusive ? fromUrl.slice(0, 1) : fromUrl;
  });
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
      const normalized = exclusive ? next.slice(0, 1) : next;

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

  // Selects a single account as the filter (used by the "View All" links).
  const filterByAccount = useCallback((account: Account) => {
    setIsEmpty(false);
    setSelectedAccounts([account]);
  }, [setIsEmpty, setSelectedAccounts]);

  return {
    selectedAccounts: isEmpty ? visibleAccounts : selectedAccounts,
    accountsFilter: (
      <div className="flex items-center justify-center">
        <div className="self-start">
          <Menu.Root closeOnSelect={false}>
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
              onSelect={account => {
                setIsEmpty(false);
                setSelectedAccounts(accounts =>
                  exclusive ? [account] : [...accounts, account]
                );
              }}
            />
          </Menu.Root>
        </div>
        <div className="flex flex-wrap gap-2 inline-full">
          {selectedAccounts.map(account => (
            <AddressPill
              key={account.address.pkh}
              address={account.address}
              data-testid="account-pill"
              onRemove={() => {
                // it's about to get empty
                setIsEmpty(selectedAccounts.length === 1);
                setSelectedAccounts(accounts =>
                  accounts.filter(acc => acc.address.pkh !== account.address.pkh)
                );
              }}
            />
          ))}
        </div>
      </div>
    ),
    isFiltered: !isEmpty,
    filterByAccount,
  };
};
