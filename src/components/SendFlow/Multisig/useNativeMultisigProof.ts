import {
  type NativeMultisigAccount,
  aggregateNativeMultisigProof,
  createNativeMultisigProofRequest,
} from "@amami/core";
import {
  multisigsActions,
  useAppDispatch,
  useAsyncActionHandler,
  useGetImplicitAccountSafe,
  useGetSecretKey,
  useSelectedNetwork,
} from "@amami/state";
import {
  type RawPkh,
  getNetworkChainId,
  proveBlsPossession,
  verifyBlsPossessionProof,
} from "@amami/tezos";
import { useDynamicModalActions } from "@amami/components";
import { CustomError } from "@amami/utils";

import { useState } from "react";

import { useToast } from "../../../hooks/useToast";

export const useNativeMultisigProof = (account: NativeMultisigAccount) => {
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
  const hasExternalParticipants = account.signers.some(
    participant => !isOwnedBlsAccount(participant.pkh)
  );
  const isFragmentValid = (pkh: RawPkh, fragment: string) => {
    const participant = account.signers.find(signer => signer.pkh === pkh);
    return !!participant && verifyBlsPossessionProof(
      participant.publicKey,
      fragment.trim(),
      account.publicKey
    );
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

  const copyFragment = (fragment: string) =>
    handleAsyncAction(async () => {
      await navigator.clipboard.writeText(fragment);
      toast({ description: "Proof fragment copied to clipboard.", status: "success" });
    });

  const copyRequest = () =>
    handleAsyncAction(async () => {
      const chainId = await getNetworkChainId(network).catch(() => undefined);
      const request = createNativeMultisigProofRequest(account, network.name, chainId);
      await navigator.clipboard.writeText(JSON.stringify(request, null, 2));
      toast({ description: "Reveal proof request copied to clipboard.", status: "success" });
    });

  const aggregateProof = () =>
    handleAsyncAction(async () => {
      const proofs = account.signers.map(signer => fragments[signer.pkh]?.trim());
      if (proofs.some(proof => !proof)) {
        throw new CustomError("All participants must provide their proof fragment");
      }
      if (
        !account.signers.every(signer =>
          isFragmentValid(signer.pkh, fragments[signer.pkh] ?? "")
        )
      ) {
        throw new CustomError("All participants must provide a valid proof fragment");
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

  const allFragmentsReady = account.signers.every(signer =>
    isFragmentValid(signer.pkh, fragments[signer.pkh] ?? "")
  );

  return {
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
  };
};
