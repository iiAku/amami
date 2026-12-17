import {
  type NativeMultisigAccount,
  type NativeMultisigPendingOperation,
  type NativeMultisigSignatureShare,
  aggregateNativeMultisigSignature,
  injectNativeMultisigProposal,
  signNativeMultisigProposal,
} from "@amami/core";
import {
  multisigsActions,
  useAppDispatch,
  useAsyncActionHandler,
  useFindNetwork,
  useGetImplicitAccountSafe,
  useGetNativePendingProposals,
  useGetSecretKey,
  useSelectedNetwork,
} from "@amami/state";
import { type RawPkh } from "@amami/tezos";
import { useDynamicModalActions } from "@amami/components";
import { CustomError } from "@amami/utils";

import { useState } from "react";

import { createNativeMultisigSigningRequest } from "./createNativeMultisigSigningRequest";
import { parseImportedSignatureShare } from "./parseImportedSignatureShare";
import { useIsExpired } from "../../../hooks/useIsExpired";
import { useToast } from "../../../hooks/useToast";
import { SuccessStep } from "../SuccessStep";

export const useNativeMultisigProposal = (
  account: NativeMultisigAccount,
  proposalId: string
) => {
  const dispatch = useAppDispatch();
  const getPendingProposals = useGetNativePendingProposals();
  const findNetwork = useFindNetwork();
  const selectedNetwork = useSelectedNetwork();
  const getImplicitAccount = useGetImplicitAccountSafe();
  const getSecretKey = useGetSecretKey();
  const { openWith } = useDynamicModalActions();
  const toast = useToast();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const [passwordFor, setPasswordFor] = useState<RawPkh | undefined>();
  const [importValue, setImportValue] = useState("");

  const proposal = getPendingProposals(account).find(({ id }) => id === proposalId);
  const isExpired = useIsExpired(proposal?.expiresAt);
  const network = proposal
    ? findNetwork(proposal.networkName) ?? selectedNetwork
    : selectedNetwork;

  const isOwnedBlsAccount = (pkh: RawPkh) => {
    const owned = getImplicitAccount(pkh);
    return owned?.type === "secret_key" && owned.curve === "bls" ? owned : undefined;
  };
  const hasExternalParticipants = account.signers.some(
    signer => !isOwnedBlsAccount(signer.pkh)
  );

  const saveProposal = (updated: NativeMultisigPendingOperation) =>
    dispatch(multisigsActions.setNativePendingProposal(updated));

  const signAsParticipant = (pkh: RawPkh, password: string) =>
    handleAsyncAction(async () => {
      if (!proposal) {
        return;
      }
      const owned = isOwnedBlsAccount(pkh);
      if (!owned) {
        throw new CustomError("This participant is not stored in this wallet");
      }
      const secretKey = await getSecretKey(owned, password);
      const signature = await signNativeMultisigProposal(secretKey, proposal);
      saveProposal({
        ...proposal,
        signatureShares: [
          ...proposal.signatureShares.filter(share => share.participant !== pkh),
          { participant: pkh, signature },
        ],
      });
      setPasswordFor(undefined);
    });

  const copySignatureShare = (share: NativeMultisigSignatureShare) =>
    handleAsyncAction(async () => {
      await navigator.clipboard.writeText(JSON.stringify(share, null, 2));
      toast({ description: "Signature share copied to clipboard.", status: "success" });
    });

  const importShare = () =>
    handleAsyncAction(() => {
      if (!proposal) {
        return Promise.resolve();
      }
      const share = parseImportedSignatureShare(importValue, account, proposal);
      saveProposal({
        ...proposal,
        signatureShares: [
          ...proposal.signatureShares.filter(
            ({ participant }) => participant !== share.participant
          ),
          share,
        ],
      });
      setImportValue("");
      return Promise.resolve();
    });

  const submit = () =>
    handleAsyncAction(async () => {
      if (!proposal) {
        return;
      }
      const aggregateSignature = await aggregateNativeMultisigSignature(
        account,
        proposal,
        network
      );
      const hash = await injectNativeMultisigProposal(
        account,
        proposal,
        aggregateSignature,
        network
      );
      dispatch(
        multisigsActions.removeNativePendingProposal({
          multisigAddress: proposal.multisigAddress,
          id: proposal.id,
        })
      );
      await openWith(<SuccessStep hash={hash} network={network} />);
    });

  const copyRequest = () =>
    handleAsyncAction(async () => {
      if (!proposal) {
        return;
      }
      const request = createNativeMultisigSigningRequest(account, proposal);
      await navigator.clipboard.writeText(JSON.stringify(request, null, 2));
      toast({ description: "Signing request copied to clipboard.", status: "success" });
    });

  const discard = () => {
    if (!proposal) {
      return;
    }
    dispatch(
      multisigsActions.removeNativePendingProposal({
        multisigAddress: proposal.multisigAddress,
        id: proposal.id,
      })
    );
  };

  const allSigned =
    !!proposal &&
    account.signers.every(signer =>
      proposal.signatureShares.some(share => share.participant === signer.pkh)
    );

  return {
    proposal,
    network,
    isExpired,
    isLoading,
    passwordFor,
    setPasswordFor,
    isOwnedBlsAccount,
    hasExternalParticipants,
    importValue,
    setImportValue,
    allSigned,
    signAsParticipant,
    copySignatureShare,
    importShare,
    submit,
    copyRequest,
    discard,
  };
};
