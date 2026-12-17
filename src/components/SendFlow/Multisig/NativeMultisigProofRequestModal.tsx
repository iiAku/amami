import {
  type NativeMultisigProofRequest,
  type SecretKeyAccount,
  parseNativeMultisigProofRequest,
} from "@amami/core";
import { useAsyncActionHandler, useGetSecretKey, useSelectedNetwork } from "@amami/state";
import { getNetworkChainId, proveBlsPossession } from "@amami/tezos";
import { Button, Dialog, Textarea } from "@amami/components";
import { CustomError } from "@amami/utils";

import { useState } from "react";

import { AddressField } from "../AddressField";
import { SignPageHeader } from "../SignPageHeader";
import { useToast } from "../../../hooks/useToast";
import { EnterPassword } from "../../Onboarding/masterPassword/password/EnterPassword";
import { FormErrorMessage } from "../../FormErrorMessage";
import { NativeMultisigProofFragmentResult } from "./NativeMultisigProofFragmentResult";

export const NativeMultisigProofRequestModal = ({
  account,
}: {
  account: SecretKeyAccount;
}) => {
  const [rawRequest, setRawRequest] = useState("");
  const [request, setRequest] = useState<NativeMultisigProofRequest>();
  const [fragment, setFragment] = useState<string>();
  const [error, setError] = useState<string>();
  const [isChecking, setIsChecking] = useState(false);
  const getSecretKey = useGetSecretKey();
  const network = useSelectedNetwork();
  const toast = useToast();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();

  const handleContinue = async () => {
    setError(undefined);
    setIsChecking(true);

    try {
      const parsed = parseNativeMultisigProofRequest(rawRequest);
      if (parsed.networkName.toLowerCase() !== network.name.toLowerCase()) {
        throw new CustomError(`This reveal proof request is for ${parsed.networkName}`);
      }
      if (!parsed.participants.includes(account.address.pkh)) {
        throw new CustomError("This account is not a participant in the requested multisig");
      }
      if (parsed.chainId) {
        let chainId: string;
        try {
          chainId = await getNetworkChainId(network);
        } catch {
          throw new CustomError("Could not verify the network chain ID");
        }
        if (chainId !== parsed.chainId) {
          throw new CustomError("This reveal proof request is for a different network chain");
        }
      }
      setRequest(parsed);
    } catch (error) {
      setError(error instanceof CustomError ? error.message : "Invalid reveal proof request");
    } finally {
      setIsChecking(false);
    }
  };

  const generateFragment = (password: string) =>
    handleAsyncAction(async () => {
      if (!request) {
        return;
      }
      const secretKey = await getSecretKey(account, password);
      setFragment(await proveBlsPossession(secretKey, request.multisigPublicKey));
    });

  const copyFragment = () =>
    handleAsyncAction(async () => {
      if (!fragment) {
        return;
      }
      await navigator.clipboard.writeText(fragment);
      toast({ description: "Proof fragment copied to clipboard.", status: "success" });
    });

  if (fragment && request) {
    return (
      <NativeMultisigProofFragmentResult
        fragment={fragment}
        isLoading={isLoading}
        multisigAddress={request.multisigAddress}
        network={network}
        onCopy={() => void copyFragment()}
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
            onSubmit={password => void generateFragment(password)}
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
          onSubmit={event => {
            event.preventDefault();
            void handleContinue();
          }}
        >
          <div className="shrink-0">
            <SignPageHeader
              description="Paste a reveal proof request to generate your proof fragment."
              mode="single"
              network={network}
              operationsType="native_multisig"
              title="Sign Reveal Proof"
            />
          </div>
          <Dialog.Body className="flex-1 overflow-y-auto pe-2 min-block-0">
            <AddressField address={account.address} label="Account" />
            <p className="mbs-4 text-sm text-gray-400">
              A coordinator can share a reveal proof request from the multisig. Paste it here to
              generate your fragment.
            </p>
            <Textarea
              aria-label="Reveal proof request"
              className="mbs-3 font-mono text-xs min-block-24"
              data-testid="reveal-proof-request"
              onChange={event => {
                setRawRequest(event.target.value);
                setError(undefined);
              }}
              placeholder='{"type":"native-multisig-proof-request",...}'
              value={rawRequest}
            />
            {error && (
              <FormErrorMessage data-testid="reveal-proof-request-error">
                {error}
              </FormErrorMessage>
            )}
          </Dialog.Body>
          <Dialog.Footer className="shrink-0">
            <Button
              className="inline-full"
              disabled={!rawRequest.trim() || isChecking}
              loading={isChecking}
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
