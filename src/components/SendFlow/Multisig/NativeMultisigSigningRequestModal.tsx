import {
  type NativeMultisigSignatureShare,
  type NativeMultisigSigningRequest,
  type SecretKeyAccount,
  parseNativeMultisigSigningRequest,
} from "@amami/core";
import { useAsyncActionHandler, useGetSecretKey, useSelectedNetwork } from "@amami/state";
import { signBlsMessage } from "@amami/tezos";
import { Button, Dialog, Textarea } from "@amami/components";
import { CustomError } from "@amami/utils";

import { type SyntheticEvent, useState } from "react";

import { AddressField } from "../AddressField";
import { SignPageHeader } from "../SignPageHeader";
import { useToast } from "../../../hooks/useToast";
import { EnterPassword } from "../../Onboarding/masterPassword/password/EnterPassword";
import { FormErrorMessage } from "../../FormErrorMessage";
import { NativeMultisigSignatureShareResult } from "./NativeMultisigSignatureShareResult";

export const NativeMultisigSigningRequestModal = ({
  account,
}: {
  account: SecretKeyAccount;
}) => {
  const [rawRequest, setRawRequest] = useState("");
  const [request, setRequest] = useState<NativeMultisigSigningRequest>();
  const [share, setShare] = useState<NativeMultisigSignatureShare>();
  const [error, setError] = useState<string>();
  const getSecretKey = useGetSecretKey();
  const network = useSelectedNetwork();
  const toast = useToast();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();

  const handleContinue = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(undefined);

    try {
      const parsed = parseNativeMultisigSigningRequest(rawRequest);
      if (parsed.networkName.toLowerCase() !== network.name.toLowerCase()) {
        throw new CustomError(`This signing request is for ${parsed.networkName}`);
      }
      if (!parsed.participants.includes(account.address.pkh)) {
        throw new CustomError("This account is not a participant in the requested multisig");
      }
      setRequest(parsed);
    } catch (error) {
      setError(error instanceof CustomError ? error.message : "Invalid signing request");
    }
  };

  const generateShare = (password: string) =>
    handleAsyncAction(async () => {
      if (!request) {
        return;
      }
      const secretKey = await getSecretKey(account, password);
      const signature = await signBlsMessage(secretKey, request.watermarkedBytes);
      setShare({ participant: account.address.pkh, signature });
    });

  const copyShare = () =>
    handleAsyncAction(async () => {
      if (!share) {
        return;
      }
      await navigator.clipboard.writeText(JSON.stringify(share, null, 2));
      toast({ description: "Signature share copied to clipboard.", status: "success" });
    });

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

  if (request) {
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

  return (
    <Dialog.Positioner>
      <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
        <form
          className="flex flex-1 flex-col min-block-0"
          onSubmit={handleContinue}
        >
          <div className="shrink-0">
            <SignPageHeader
              description="Paste a native multisig signing request to create your signature share."
              mode="single"
              network={network}
              operationsType="native_multisig"
              title="Sign Operation Request"
            />
          </div>
          <Dialog.Body className="flex-1 overflow-y-auto pe-2 min-block-0">
            <AddressField address={account.address} label="Account" />
            <p className="mbs-4 text-sm text-gray-400">
              A coordinator can share a signing request from the multisig. Paste it here to sign
              with this account.
            </p>
            <Textarea
              aria-label="Signing request"
              className="mbs-3 font-mono text-xs min-block-24"
              data-testid="signing-request"
              onChange={event => {
                setRawRequest(event.target.value);
                setError(undefined);
              }}
              placeholder='{"type":"native-multisig-request",...}'
              value={rawRequest}
            />
            {error && (
              <FormErrorMessage data-testid="signing-request-error">
                {error}
              </FormErrorMessage>
            )}
          </Dialog.Body>
          <Dialog.Footer className="shrink-0">
            <Button
              className="inline-full"
              disabled={!rawRequest.trim()}
              size="lg"
              type="submit"
            >
              Continue
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
