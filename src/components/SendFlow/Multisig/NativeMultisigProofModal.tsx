import { type NativeMultisigAccount } from "@amami/core";
import { Button, Dialog } from "@amami/components";

import { NativeMultisigProofFragmentRow } from "./NativeMultisigProofFragmentRow";
import { useNativeMultisigProof } from "./useNativeMultisigProof";
import { EnterPassword } from "../../Onboarding/masterPassword/password/EnterPassword";
import { AddressField } from "../AddressField";
import { SignPageHeader } from "../SignPageHeader";

export const NativeMultisigProofModal = ({ account }: { account: NativeMultisigAccount }) => {
  const {
    fragments,
    setFragments,
    passwordFor,
    setPasswordFor,
    network,
    isLoading,
    isOwnedBlsAccount,
    hasExternalParticipants,
    isFragmentValid,
    generateFragment,
    copyFragment,
    copyRequest,
    aggregateProof,
    allFragmentsReady,
  } = useNativeMultisigProof(account);

  if (passwordFor) {
    return (
      <Dialog.Positioner>
        <Dialog.Content>
          <Dialog.CloseTrigger aria-label="Close" />
          <EnterPassword
            isLoading={isLoading}
            onSubmit={password => void generateFragment(passwordFor, password)}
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
            void aggregateProof();
          }}
        >
          <div className="shrink-0">
            <SignPageHeader
              description="Collect a proof of possession for the aggregate key from every participant."
              mode="single"
              network={network}
              operationsType="native_multisig"
              title="Reveal Multisig"
            />
          </div>
          <Dialog.Body className="flex-1 overflow-y-auto pe-2 min-block-0">
            <AddressField address={account.address} label="Multisig" />

            <p className="mbs-5 text-sm text-gray-400">
              {hasExternalParticipants
                ? "Owned participants generate their proof with their password. External participants can use Copy proof request on their own Amami and share the resulting fragment."
                : "Every participant is stored in this wallet. Generate each proof with its password and save the aggregated reveal proof."}
            </p>

            <div className="mbs-3 flex flex-col">
              {account.signers.map(participant => {
                const fragment = fragments[participant.pkh] ?? "";
                return (
                  <NativeMultisigProofFragmentRow
                    fragment={fragment}
                    isOwned={!!isOwnedBlsAccount(participant.pkh)}
                    isValid={isFragmentValid(participant.pkh, fragment)}
                    key={participant.pkh}
                    onCopyFragment={value => void copyFragment(value)}
                    onFragmentChange={value =>
                      setFragments(previous => ({
                        ...previous,
                        [participant.pkh]: value,
                      }))
                    }
                    onGenerateProof={() => setPasswordFor(participant.pkh)}
                    participant={participant}
                  />
                );
              })}
            </div>

            {hasExternalParticipants && (
              <div className="mbs-5">
                <p className="mbe-2 text-sm font-semibold">External participants</p>
                <Button
                  className="mbs-2 inline-full"
                  data-testid="copy-reveal-proof-request"
                  disabled={isLoading}
                  onClick={() => void copyRequest()}
                  size="lg"
                  type="button"
                  variant="tertiary"
                >
                  Copy proof request
                </Button>
              </div>
            )}
          </Dialog.Body>
          <Dialog.Footer className="shrink-0">
            <Button
              className="inline-full"
              disabled={!allFragmentsReady}
              loading={isLoading}
              size="lg"
              type="submit"
            >
              Save reveal proof
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
