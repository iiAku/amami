import { Button, useDynamicModalActions } from "@amami/components";
import { type Account, getAccountGroupLabel } from "@amami/core";
import { useVisibleAccounts } from "@amami/state";

import { compact, groupBy } from "@amami/utils";

import { AccountGroup } from "./AccountGroup";
import { AddAccountIcon, KeyIcon } from "../../assets/icons";
import { NestedScroll } from "../../components/NestedScroll";
import { useOnboardingModal } from "../../components/Onboarding/useOnboardingModal";
import { NameMultisigFormPage } from "../../components/SendFlow/MultisigAccount/NameMultisigFormPage";

export const AccountsList = ({
  selectedAccountPkh,
  onSelectAccount,
}: {
  selectedAccountPkh?: string | null;
  onSelectAccount?: (account: Account) => void;
}) => {
  const accounts = useVisibleAccounts();
  const accountsByKind = groupBy(accounts, getAccountGroupLabel);
  const { openWith } = useDynamicModalActions();
  const { onOpen, modalElement } = useOnboardingModal();

  const entries = Object.entries(accountsByKind);
  const isNormalGroup = (group: Account[]) =>
    group[0].type === "mnemonic" || group[0].type === "secret_key";
  const orderedEntries = [
    ...entries.filter(([, group]) => isNormalGroup(group)),
    ...entries.filter(([, group]) => group[0].type === "ledger"),
    ...entries.filter(([, group]) => group[0].type === "multisig"),
  ];

  const accountTiles = orderedEntries.map(([accountGroupLabel, accountsByType]) => {
    const groupSelectedAccountPkh = accountsByType.some(
      account => account.address.pkh === selectedAccountPkh
    )
      ? selectedAccountPkh
      : null;

    return (
      <AccountGroup
        key={accountGroupLabel}
        accounts={accountsByType}
        groupLabel={accountGroupLabel}
        onSelectAccount={onSelectAccount}
        selectedAccountPkh={groupSelectedAccountPkh}
      />
    );
  });

  return (
    <>
      <div className="me-0 block-full">
        <NestedScroll>
          {compact(accountTiles)}
          <div className="mbs-4 flex flex-col gap-2">
            <Button
              className="
                border border-dashed border-gray-500 bg-black block-22.5
                inline-full
              "
              onClick={onOpen}
              variant="outline"
            >
              <p className="
                flex items-center gap-1 text-sm font-normal text-gray-400
              ">
                <AddAccountIcon
                  className="shrink-0 block-3.5 inline-3.5"
                  stroke="currentcolor"
                />
                Add Account
              </p>
            </Button>
            <Button
              className="
                border border-dashed border-gray-500 bg-black block-22.5
                inline-full
              "
              onClick={() => openWith(<NameMultisigFormPage />)}
              variant="outline"
            >
              <p className="
                flex items-center gap-1 text-sm font-normal text-gray-400
              ">
                <KeyIcon className="shrink-0 block-3.5 inline-3.5" stroke="currentcolor" />
                Create New Multisig
              </p>
            </Button>
          </div>
        </NestedScroll>
      </div>
      {modalElement}
    </>
  );
};
