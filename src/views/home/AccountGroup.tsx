import { useDynamicModalActions } from "@amami/components";
import { type Account, type ImplicitAccount, getAccountGroupDisplayLabel } from "@amami/core";
import { useImplicitAccounts, useRemoveMnemonic, useRemoveNonMnemonic } from "@amami/state";
import { CustomError } from "@amami/utils";

import { AccountGroupPopover } from "./AccountGroupPopover";
import { DeriveMnemonicAccountModal } from "./DeriveMnemonicAccountModal";
import { AccountTile } from "../../components/AccountTile/AccountTile";
import { ConfirmationModal } from "../../components/ConfirmationModal";
import { getOffboardingRemovalDescription } from "../../utils/accountRemovalDescription";
import { offboardKeepingSettings } from "../../utils/offboard";

const isImplicitAccount = (account: Account): account is ImplicitAccount =>
  account.type !== "multisig";

export const AccountGroup = ({
  groupLabel,
  accounts,
  selectedAccountPkh,
  onSelectAccount,
}: {
  accounts: Account[];
  groupLabel: string;
  selectedAccountPkh?: string | null;
  onSelectAccount?: (account: Account) => void;
}) => {
  const first = accounts[0];
  const isMultisig = first.type === "multisig";
  const isMnemonic = first.type === "mnemonic";
  const displayLabel = getAccountGroupDisplayLabel(first);
  const { openWith, close: closeModal } = useDynamicModalActions();
  const removeMnemonic = useRemoveMnemonic();
  const removeNonMnemonic = useRemoveNonMnemonic();
  const isLastImplicitAccounts = useImplicitAccounts().length === accounts.length;

  const title = "Remove All Accounts";
  let description: string;
  let buttonLabel = "Remove All";

  const label = getAccountGroupDisplayLabel(first);
  if (isLastImplicitAccounts) {
    description = isImplicitAccount(first)
      ? getOffboardingRemovalDescription(first.type, "all")
      : `Are you sure you want to remove all of your ${label}?`;
    buttonLabel = "Remove & Off-board";
  } else if (isMnemonic) {
    description = `Are you sure you want to remove all accounts derived from ${label}?`;
  } else {
    description = `Are you sure you want to remove all of your ${label}?`;
  }

  const onRemove = () =>
    openWith(
      <ConfirmationModal
        buttonLabel={buttonLabel}
        description={description}
        onSubmit={async () => {
          if (isMnemonic) {
            removeMnemonic(first.seedFingerPrint);
          } else if (!isMultisig) {
            removeNonMnemonic(first.type);
          }

          if (isLastImplicitAccounts) {
            await offboardKeepingSettings();
          }
        }}
        title={title}
      />
    );

  const onDerive = () => {
    if (!isMnemonic) {
      throw new CustomError("Can't derive a non mnemonic account!");
    }
    return openWith(
      <DeriveMnemonicAccountModal fingerPrint={first.seedFingerPrint} onDone={closeModal} />
    );
  };

  return (
    <div data-testid={`account-group-${groupLabel}`}>
      <div className="my-4 flex items-center justify-between max-block-6.5">
        <div className="flex items-center gap-2">
          <h2
            aria-label={label}
            className="text-sm font-medium"
            data-testid="group-title"
          >
            {displayLabel}
          </h2>
        </div>

        {!isMultisig && (
          <AccountGroupPopover onCreate={isMnemonic ? onDerive : undefined} onRemove={onRemove} />
        )}
      </div>

      {accounts.map(account => (
        <div className="mbe-2" key={account.address.pkh}>
          <AccountTile
            account={account}
            isSelected={selectedAccountPkh === account.address.pkh}
            onSelect={onSelectAccount}
          />
        </div>
      ))}
    </div>
  );
};
