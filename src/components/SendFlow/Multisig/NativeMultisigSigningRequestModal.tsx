import { type SecretKeyAccount } from "@amami/core";
import { Dialog } from "@amami/components";

import { NativeMultisigSignatureShareResult } from "./NativeMultisigSignatureShareResult";
import { NativeMultisigSigningRequestPaste } from "./NativeMultisigSigningRequestPaste";
import { NativeMultisigSigningRequestReview } from "./NativeMultisigSigningRequestReview";
import { useNativeMultisigSigningRequest } from "./useNativeMultisigSigningRequest";
import { EnterPassword } from "../../Onboarding/masterPassword/password/EnterPassword";

export const NativeMultisigSigningRequestModal = ({
  account,
}: {
  account: SecretKeyAccount;
}) => {
  const {
    rawRequest,
    updateRawRequest,
    request,
    error,
    isChecking,
    isExpired,
    network,
    isLoading,
    passwordRequested,
    share,
    requestPassword,
    clearRequest,
    handleContinue,
    generateShare,
    copyShare,
  } = useNativeMultisigSigningRequest(account);

  if (share && request) {
    return (
      <NativeMultisigSignatureShareResult
        isLoading={isLoading}
        multisigAddress={request.multisigAddress}
        network={network}
        onCopy={() => void copyShare()}
        share={share}
      />
    );
  }

  if (request && passwordRequested) {
    return (
      <Dialog.Positioner>
        <Dialog.Content>
          <Dialog.CloseTrigger aria-label="Close" />
          <EnterPassword
            isLoading={isLoading}
            onSubmit={password => void generateShare(password)}
          />
        </Dialog.Content>
      </Dialog.Positioner>
    );
  }

  if (request) {
    return (
      <NativeMultisigSigningRequestReview
        accountPkh={account.address.pkh}
        isExpired={isExpired}
        network={network}
        onBack={clearRequest}
        onSign={requestPassword}
        request={request}
      />
    );
  }

  return (
    <NativeMultisigSigningRequestPaste
      account={account}
      error={error}
      isChecking={isChecking}
      network={network}
      onRawRequestChange={updateRawRequest}
      onSubmit={() => void handleContinue()}
      rawRequest={rawRequest}
    />
  );
};
