import { useDynamicModalActions } from "@amami/components";
import { type Account, isNativeMultisigAccount } from "@amami/core";
import {
  accountsActions,
  useAppDispatch,
  useImplicitAccounts,
  useRemoveAccount,
  useRemoveNativeMultisigAccount,
  useVisibleAccounts,
} from "@amami/state";
import { type RawPkh } from "@amami/tezos";
import { useNavigate } from "react-router";

import { ConfirmationModal } from "../ConfirmationModal";
import { NativeMultisigRequestWizardModal } from "../SendFlow/Multisig/Wizard/NativeMultisigRequestWizardModal";
import { NativeMultisigReadyModal } from "../SendFlow/Multisig/Wizard/NativeMultisigReadyModal";
import { NativeMultisigSetupWizardModal } from "../SendFlow/Multisig/Wizard/NativeMultisigSetupWizardModal";
import { getNativeMultisigSetupStatus } from "../SendFlow/Multisig/Wizard/nativeMultisigSetup";
import {
  NATIVE_MULTISIG_SIGN_REQUEST_HINT,
  getLocalNativeMultisigSigners,
} from "../SendFlow/Multisig/Wizard/nativeMultisigSigners";
import { AccountInfoModal } from "./AccountInfo/AccountInfoModal";
import { RenameAccountModal } from "./RenameAccountModal";
import { RenameRemoveMenu } from "../RenameRemoveMenu";
import { useToast } from "../../hooks/useToast";
import { getOffboardingRemovalDescription } from "../../utils/accountRemovalDescription";
import { offboardKeepingSettings } from "../../utils/offboard";

export const RenameRemoveMenuSwitch = ({
  account,
  onCloseDrawer,
}: {
  account: Account;
  onCloseDrawer?: () => void;
}) => {
  const { openWith } = useDynamicModalActions();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const implicitAccounts = useImplicitAccounts();
  const isLastImplicitAccount = implicitAccounts.length === 1;
  const visibleAccounts = useVisibleAccounts();
  const isLastVisibleAccount =
    visibleAccounts.length === 1 && visibleAccounts[0].address.pkh === account.address.pkh;
  const removeAccount = useRemoveAccount();
  const removeNativeMultisigAccount = useRemoveNativeMultisigAccount();
  const onShowAccountInfo = () => openWith(<AccountInfoModal account={account} />);
  const nativeAccount =
    account.type === "multisig" && isNativeMultisigAccount(account)
      ? account
      : undefined;
  const setupStatus = nativeAccount
    ? getNativeMultisigSetupStatus(nativeAccount)
    : undefined;
  const onContinueSetup =
    nativeAccount && setupStatus
      ? () =>
          openWith(
            <NativeMultisigSetupWizardModal initialAccount={nativeAccount} />,
            { size: "md" }
          )
      : undefined;
  const onShareReadyJson = nativeAccount?.proof
    ? () =>
        openWith(<NativeMultisigReadyModal account={nativeAccount} />, {
          size: "md",
        })
    : undefined;
  const openSignMultisigRequest = (preferredPkh: RawPkh) =>
    void openWith(
      <NativeMultisigRequestWizardModal preferredPkh={preferredPkh} role="participant" />,
      { size: "lg" }
    );
  const signMultisigRequest = (() => {
    if (account.type === "secret_key" && account.curve === "bls") {
      return { onClick: () => openSignMultisigRequest(account.address.pkh) };
    }
    if (!nativeAccount) {
      return undefined;
    }
    const localSigner = getLocalNativeMultisigSigners(nativeAccount, implicitAccounts).at(0);
    return {
      disabled: !localSigner,
      hint: NATIVE_MULTISIG_SIGN_REQUEST_HINT,
      onClick: () => {
        if (localSigner) {
          openSignMultisigRequest(localSigner.address.pkh);
        }
      },
    };
  })();

  const onHide = isLastVisibleAccount
    ? undefined
    : () => {
      dispatch(accountsActions.setAccountHidden({ pkh: account.address.pkh, hidden: true }));
      toast({
        description: "You can unhide it from Settings > Hidden accounts.",
        status: "success",
        title: "Account hidden",
      });
      if (onCloseDrawer) {
        onCloseDrawer();
      } else {
        void navigate("/");
      }
    };

  let onRemove = undefined;
  switch (account.type) {
    case "secret_key":
    case "ledger":
      onRemove = () =>
        openWith(
          <ConfirmationModal
            buttonLabel={buttonLabel}
            description={description}
            onSubmit={async () => {
              removeAccount(account);

              if (isLastImplicitAccount) {
                await offboardKeepingSettings();
                return;
              }

              void navigate("/");
            }}
            title={title}
          />
        );
      break;
    case "mnemonic":
      break;
    case "multisig":
      if (isNativeMultisigAccount(account)) {
        onRemove = () =>
          openWith(
            <ConfirmationModal
              buttonLabel={buttonLabel}
              description={description}
              onSubmit={() => {
                removeNativeMultisigAccount(account);
                void navigate("/");
              }}
              title={title}
            />
          );
      }
  }

  const title = "Remove Account";
  let description = "Are you sure you want to remove this account?";
  let buttonLabel = "Remove Account";

  if (
    isLastImplicitAccount &&
    (account.type === "secret_key" || account.type === "ledger")
  ) {
    description = getOffboardingRemovalDescription(account.type, "single");
    buttonLabel = "Remove & Off-board";
  }

  return (
    <RenameRemoveMenu
      onContinueSetup={onContinueSetup}
      onHide={onHide}
      onRemove={onRemove}
      onRename={() => openWith(<RenameAccountModal account={account} />)}
      onShareReadyJson={onShareReadyJson}
      onShowAccountInfo={onShowAccountInfo}
      signMultisigRequest={signMultisigRequest}
    />
  );
};
