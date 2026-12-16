import {
  type NativeMultisigAccount,
  aggregateNativeMultisigProof,
} from "@amami/core";
import {
  multisigsActions,
  useAppDispatch,
  useAsyncActionHandler,
  useGetImplicitAccountSafe,
  useGetSecretKey,
  useSelectedNetwork,
} from "@amami/state";
import { type RawPkh, proveBlsPossession } from "@amami/tezos";
import { Button, Dialog, Input, useDynamicModalActions } from "@amami/components";
import { CustomError } from "@amami/utils";

import { useState } from "react";

import { CheckmarkIcon } from "../../../assets/icons";
import { MultisigParticipantRow } from "../../AccountDrawer/AssetsPanel/MultisigPendingOperations/MultisigParticipantRow";
import { EnterPassword } from "../../Onboarding/masterPassword/password/EnterPassword";
import { useToast } from "../../../hooks/useToast";
import { AddressField } from "../AddressField";
import { SignPageHeader } from "../SignPageHeader";

export const NativeMultisigProofModal = ({ account }: { account: NativeMultisigAccount }) => {
  const [fragments, setFragments] = useState<Partial<Record<RawPkh, string>>>({});
  const [passwordFor, setPasswordFor] = useState<RawPkh | undefined>();
  const dispatch = useAppDispatch();
  const getImplicitAccount = useGetImplicitAccountSafe();
  const getSecretKey = useGetSecretKey();
  const network = useSelectedNetwork();
  const { close } = useDynamicModalActions();
  const toast = useToast();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();

  const isOwnedBlsAccount = (pkh: RawPkh) => {
    const owned = getImplicitAccount(pkh);
    return owned?.type === "secret_key" && owned.curve === "bls" ? owned : undefined;
  };

  const generateFragment = (pkh: RawPkh, password: string) =>
    handleAsyncAction(async () => {
      const owned = isOwnedBlsAccount(pkh);
      if (!owned) {
        throw new CustomError("This participant is not stored in this wallet");
      }
      const secretKey = await getSecretKey(owned, password);
      const fragment = await proveBlsPossession(secretKey, account.publicKey);
      setFragments(previous => ({ ...previous, [pkh]: fragment }));
      setPasswordFor(undefined);
    });

  const aggregateProof = () =>
    handleAsyncAction(async () => {
      const proofs = account.signers.map(signer => fragments[signer.pkh]?.trim());
      if (proofs.some(proof => !proof)) {
        throw new CustomError("All participants must provide their proof fragment");
      }
      const proof = await aggregateNativeMultisigProof(
        account,
        proofs as string[],
        network
      );
      dispatch(multisigsActions.setNativeMultisigProof({ pkh: account.address.pkh, proof }));
      toast({ description: "Reveal proof saved. The multisig can now send operations.", status: "success" });
      close();
    });

  const allFragmentsReady = account.signers.every(signer => !!fragments[signer.pkh]?.trim());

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
              Owned participants generate their proof with their password. External participants
              must paste the proof fragment they created over the multisig public key.
            </p>

            <div className="mbs-3 flex flex-col">
              {account.signers.map(participant => {
                const owned = isOwnedBlsAccount(participant.pkh);
                const fragment = fragments[participant.pkh] ?? "";
                return (
                  <MultisigParticipantRow address={participant} key={participant.pkh}>
                    {fragment ? (
                      <div className="
                        flex items-center gap-1 text-sm text-gray-300
                      ">
                        <CheckmarkIcon className="block-4 inline-4" />
                        Ready
                      </div>
                    ) : owned ? (
                      <Button
                        data-testid={`generate-proof-${participant.pkh}`}
                        onClick={() => setPasswordFor(participant.pkh)}
                        size="sm"
                      >
                        Generate proof
                      </Button>
                    ) : (
                      <Input
                        aria-label={`Proof fragment for ${participant.pkh}`}
                        className="max-inline-44"
                        data-testid={`proof-fragment-${participant.pkh}`}
                        onChange={event => {
                          const value = event.target.value;
                          setFragments(previous => ({
                            ...previous,
                            [participant.pkh]: value,
                          }));
                        }}
                        placeholder="BLsig..."
                        size="sm"
                        value={fragment}
                      />
                    )}
                  </MultisigParticipantRow>
                );
              })}
            </div>
          </Dialog.Body>
          <Dialog.Footer className="shrink-0">
            <Button
              className="inline-full"
              disabled={!allFragmentsReady}
              loading={isLoading}
              size="lg"
              type="submit"
            >
              Aggregate & Save Proof
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
