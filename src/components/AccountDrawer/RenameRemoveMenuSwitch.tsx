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
import { useNavigate } from "react-router";

import { ConfirmationModal } from "../ConfirmationModal";
import { NativeMultisigProofModal } from "../SendFlow/Multisig/NativeMultisigProofModal";
import { NativeMultisigProofRequestModal } from "../SendFlow/Multisig/NativeMultisigProofRequestModal";
import { NativeMultisigSigningRequestModal } from "../SendFlow/Multisig/NativeMultisigSigningRequestModal";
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
  const isLastImplicitAccount = useImplicitAccounts().length === 1;
  const visibleAccounts = useVisibleAccounts();
  const isLastVisibleAccount =
    visibleAccounts.length === 1 && visibleAccounts[0].address.pkh === account.address.pkh;
  const removeAccount = useRemoveAccount();
  const removeNativeMultisigAccount = useRemoveNativeMultisigAccount();
  const onShowAccountInfo = () => openWith(<AccountInfoModal account={account} />);
  const onSignRevealProof =
    account.type === "secret_key" && account.curve === "bls"
      ? () => openWith(<NativeMultisigProofRequestModal account={account} />)
      : undefined;
  const onSignOperationRequest =
    account.type === "secret_key" && account.curve === "bls"
      ? () => openWith(<NativeMultisigSigningRequestModal account={account} />)
      : undefined;
  const onCollectRevealProof =
    account.type === "multisig" && isNativeMultisigAccount(account) && !account.proof
      ? () => openWith(<NativeMultisigProofModal account={account} />, { size: "sm" })
      : undefined;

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
      onHide={onHide}
      onCollectRevealProof={onCollectRevealProof}
      onRemove={onRemove}
      onRename={() => openWith(<RenameAccountModal account={account} />)}
      onShowAccountInfo={onShowAccountInfo}
      onSignOperationRequest={onSignOperationRequest}
      onSignRevealProof={onSignRevealProof}
    />
  );
};
