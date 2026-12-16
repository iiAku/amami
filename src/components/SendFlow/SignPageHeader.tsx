import { type AccountOperations, type ImplicitAccount } from "@amami/core";
import { Dialog, useDialogCloseBlocked } from "@amami/components";
import { type Network } from "@amami/tezos";

import { type PropsWithChildren } from "react";

import { FlowPageHeading, HeaderWrapper } from "./FormPageHeader";
import { type SignPageMode } from "./utils";
import { ModalBackButton } from "../ModalBackButton";

export const headerText = (
  operationType: AccountOperations["type"],
  mode: SignPageMode
): string => {
  if (operationType === "native_multisig") {
    return mode === "batch" ? "Review Batch Request" : "Review Transaction Request";
  }

  let action;
  switch (operationType) {
    case "implicit":
      action = mode === "batch" ? "Submit" : "Confirm";
      break;
    case "proposal":
      action = "Propose";
  }
  switch (mode) {
    case "single":
      return `${action} Transaction`;
    case "batch":
      return `${action} Batch`;
  }
};

export const subTitle = (signer?: ImplicitAccount): string | undefined => {
  if (!signer) {
    return undefined;
  }
  switch (signer.type) {
    case "ledger":
      return;
    case "mnemonic":
    case "secret_key":
      return "Enter your password to confirm this transaction.";
  }
};

// TODO: pass in AccountOperations instead of signer & operationsType
export const SignPageHeader = ({
  goBack,
  mode,
  operationsType,
  signer,
  network,
  title,
  description,
  children,
}: PropsWithChildren<{
  goBack?: () => void;
  mode: SignPageMode;
  operationsType: AccountOperations["type"];
  signer?: ImplicitAccount;
  network?: Network;
  title?: string;
  description?: string;
}>) => {
  const closeBlocked = useDialogCloseBlocked();
  const resolvedTitle = title || headerText(operationsType, mode);
  const resolvedDescription = description || subTitle(signer);
  const showBackButton = goBack && !closeBlocked;

  return (
    <HeaderWrapper compact={true}>
      {showBackButton && <ModalBackButton onClick={goBack} />}
      <FlowPageHeading
        network={network}
        subTitle={resolvedDescription}
        title={resolvedTitle}
        titleTestId="sign-page-header"
      />
      <Dialog.CloseTrigger aria-label="Close" />
      {children}
    </HeaderWrapper>
  );
};
