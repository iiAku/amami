import {
  type NativeMultisigAccount,
  type NativeMultisigPendingOperation,
  type NativeMultisigSignatureShare,
  aggregateNativeMultisigSignature,
  createNativeMultisigProposal,
  createNativeMultisigSigningRequest,
  estimate,
  injectNativeMultisigProposal,
  isNativeMultisigAccount,
  makeAccountOperations,
  parseNativeMultisigSignatureShare,
  signNativeMultisigProposal,
  verifyNativeMultisigSignatureShare,
} from "@amami/core";
import { type RawPkh, getNetworkChainId } from "@amami/tezos";
import { useDynamicModalActions } from "@amami/components";
import {
  multisigsActions,
  useAppDispatch,
  useAsyncActionHandler,
  useFindNetwork,
  useGetImplicitAccountSafe,
  useGetNativePendingProposals,
  useGetSecretKey,
  useMultisigAccounts,
  useSelectedNetwork,
} from "@amami/state";
import { CustomError } from "@amami/utils";

import { useState } from "react";

import { useIsExpired } from "../../../../hooks/useIsExpired";
import { useToast } from "../../../../hooks/useToast";
import { SuccessStep } from "../../SuccessStep";
import { useJsonPacketInput } from "./useJsonPacketInput";

export const useCoordinatorRequestWizard = ({
  account,
  proposalId,
}: {
  account: NativeMultisigAccount;
  proposalId: string;
}) => {
  const dispatch = useAppDispatch();
  const multisigAccounts = useMultisigAccounts();
  const getPendingProposals = useGetNativePendingProposals();
  const findNetwork = useFindNetwork();
  const selectedNetwork = useSelectedNetwork();
  const getImplicitAccount = useGetImplicitAccountSafe();
  const getSecretKey = useGetSecretKey();
  const { openWith } = useDynamicModalActions();
  const toast = useToast();
  const { handleAsyncAction, isLoading } = useAsyncActionHandler();

  const storedAccount = multisigAccounts.find(
    multisig => multisig.address.pkh === account.address.pkh
  );
  const currentAccount =
    storedAccount && isNativeMultisigAccount(storedAccount)
      ? storedAccount
      : account;
  const initialProposal = getPendingProposals(currentAccount).find(
    proposal => proposal.id === proposalId
  );
  const [activeProposalId, setActiveProposalId] = useState(proposalId);
  const proposal = getPendingProposals(currentAccount).find(
    proposal => proposal.id === activeProposalId
  );
  const [step, setStep] = useState(
    initialProposal?.wizardStage === "share-request" ? 1 : 2
  );
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [selectedLocalPkhs, setSelectedLocalPkhs] = useState<RawPkh[]>();
  const shareInput = useJsonPacketInput(parseNativeMultisigSignatureShare);
  const [shareError, setShareError] = useState<string>();
  const network = proposal
    ? findNetwork(proposal.networkName) ?? selectedNetwork
    : selectedNetwork;
  const isExpired = useIsExpired(proposal?.expiresAt);

  const localSignerPkhs = currentAccount.signers
    .filter(signer => {
      const owned = getImplicitAccount(signer.pkh);
      return owned?.type === "secret_key" && owned.curve === "bls";
    })
    .map(signer => signer.pkh);
  const unsignedLocalPkhs = localSignerPkhs.filter(
    pkh => !proposal?.signatureShares.some(share => share.participant === pkh)
  );
  const effectiveSelectedLocalPkhs = (
    selectedLocalPkhs === undefined ? unsignedLocalPkhs : selectedLocalPkhs
  ).filter(pkh => unsignedLocalPkhs.includes(pkh));
  const signedCount = proposal
    ? currentAccount.signers.filter(signer =>
        proposal.signatureShares.some(share => share.participant === signer.pkh)
      ).length
    : 0;
  const allSigned = !!proposal && signedCount === currentAccount.signers.length;

  let requestJson: string | undefined;
  let requestJsonError: string | undefined;
  if (proposal) {
    try {
      requestJson = JSON.stringify(
        createNativeMultisigSigningRequest(currentAccount, proposal),
        null,
        2
      );
    } catch (error) {
      requestJsonError =
        error instanceof CustomError ? error.message : "Could not build the signing request";
    }
  }

  const setStage = (wizardStage: "share-request" | "collect-signatures") => {
    if (!proposal) {
      return;
    }
    dispatch(
      multisigsActions.setNativePendingProposalStage({
        multisigAddress: proposal.multisigAddress,
        id: proposal.id,
        wizardStage,
      })
    );
  };

  const goToCollectStep = () => {
    setStage("collect-signatures");
    setStep(2);
  };

  const backToShareStep = () => {
    if (!proposal) {
      return;
    }
    setStage("share-request");
    setStep(1);
  };

  const selectLocalForSigning = (pkh: RawPkh) => {
    if (!localSignerPkhs.includes(pkh)) {
      return;
    }
    dispatch(
      multisigsActions.setNativePendingProposalStage({
        multisigAddress: proposal?.multisigAddress ?? currentAccount.address.pkh,
        id: proposal?.id ?? proposalId,
        wizardStage: "collect-signatures",
      })
    );
    setSelectedLocalPkhs([pkh]);
    setStep(2);
  };

  const toggleLocalSigner = (pkh: RawPkh) => {
    setSelectedLocalPkhs(previous => {
      const base =
        previous === undefined
          ? unsignedLocalPkhs
          : previous.filter(value => unsignedLocalPkhs.includes(value));
      return base.includes(pkh)
        ? base.filter(value => value !== pkh)
        : [...base, pkh];
    });
  };

  const changeShareInput = (value: string) => {
    setShareError(undefined);
    shareInput.handleChange(value);
  };

  const addExternalShare = () => {
    const parsed = shareInput.parsed;
    if (!proposal || !parsed) {
      return;
    }
    try {
      const share: NativeMultisigSignatureShare = {
        requestId: parsed.requestId,
        participant: parsed.participant,
        signature: parsed.signature,
      };
      verifyNativeMultisigSignatureShare(share, currentAccount, proposal);
      dispatch(
        multisigsActions.setNativePendingProposal({
          ...proposal,
          signatureShares: [
            ...proposal.signatureShares.filter(
              existing => existing.participant !== share.participant
            ),
            share,
          ],
        })
      );
      shareInput.reset();
      setShareError(undefined);
    } catch (error) {
      setShareError(
        error instanceof CustomError ? error.message : "Invalid signature share"
      );
    }
  };

  const signSelectedLocals = () => {
    if (effectiveSelectedLocalPkhs.length === 0) {
      return;
    }
    setPasswordOpen(true);
  };

  const submitPassword = (password: string) =>
    handleAsyncAction(async () => {
      if (!proposal || !passwordOpen) {
        return;
      }
      if (proposal.expiresAt !== undefined && Date.now() > proposal.expiresAt) {
        throw new CustomError("The signing request has expired");
      }
      const pkhs = effectiveSelectedLocalPkhs;
      if (pkhs.length === 0) {
        return;
      }
      const newShares: NativeMultisigSignatureShare[] = [];
      for (const pkh of pkhs) {
        const owned = getImplicitAccount(pkh);
        if (!owned || owned.type !== "secret_key" || owned.curve !== "bls") {
          throw new CustomError("This participant is not stored in this wallet");
        }
        const secretKey = await getSecretKey(owned, password);
        const signature = await signNativeMultisigProposal(secretKey, proposal);
        newShares.push({ requestId: proposal.id, participant: pkh, signature });
      }
      dispatch(
        multisigsActions.setNativePendingProposal({
          ...proposal,
          signatureShares: [
            ...proposal.signatureShares.filter(
              share => !pkhs.includes(share.participant)
            ),
            ...newShares,
          ],
        })
      );
      setPasswordOpen(false);
      setSelectedLocalPkhs(undefined);
    });

  const regenerateRequest = () =>
    handleAsyncAction(async () => {
      if (!proposal) {
        return;
      }
      const activeNetwork = findNetwork(proposal.networkName);
      if (!activeNetwork) {
        throw new CustomError(
          "This signing request belongs to a network that is no longer available."
        );
      }
      if (!proposal.chainId) {
        throw new CustomError("The signing request is missing the network chain ID.");
      }
      const currentChainId = await getNetworkChainId(activeNetwork).catch(() => {
        throw new CustomError("Could not verify the network chain ID");
      });
      if (currentChainId !== proposal.chainId) {
        throw new CustomError(
          "The network changed after this request was estimated. Please review and sign again."
        );
      }
      const estimated = await estimate(
        makeAccountOperations(currentAccount, undefined, proposal.operations),
        activeNetwork
      );
      const nextProposal: NativeMultisigPendingOperation =
        await createNativeMultisigProposal(estimated, activeNetwork);
      dispatch(
        multisigsActions.removeNativePendingProposal({
          multisigAddress: proposal.multisigAddress,
          id: proposal.id,
        })
      );
      dispatch(multisigsActions.setNativePendingProposal(nextProposal));
      setActiveProposalId(nextProposal.id);
      setSelectedLocalPkhs(undefined);
      setStep(1);
      toast({
        description: "A new signing request was created with the same operations.",
        status: "success",
      });
    });

  const submitOperation = () =>
    handleAsyncAction(async () => {
      if (!proposal) {
        return;
      }
      if (!allSigned) {
        throw new CustomError("All participants must sign this signing request");
      }
      if (proposal.expiresAt !== undefined && Date.now() > proposal.expiresAt) {
        throw new CustomError("The signing request has expired");
      }
      const activeNetwork = findNetwork(proposal.networkName);
      if (!activeNetwork) {
        throw new CustomError(
          "This signing request belongs to a network that is no longer available."
        );
      }
      if (!proposal.chainId) {
        throw new CustomError("The signing request is missing the network chain ID.");
      }
      const currentChainId = await getNetworkChainId(activeNetwork).catch(() => {
        throw new CustomError("Could not verify the network chain ID");
      });
      if (currentChainId !== proposal.chainId) {
        throw new CustomError(
          "The network changed after this request was estimated. Please review and sign again."
        );
      }
      const aggregateSignature = await aggregateNativeMultisigSignature(
        currentAccount,
        proposal,
        activeNetwork
      );
      const hash = await injectNativeMultisigProposal(
        currentAccount,
        proposal,
        aggregateSignature,
        activeNetwork
      );
      dispatch(
        multisigsActions.removeNativePendingProposal({
          multisigAddress: proposal.multisigAddress,
          id: proposal.id,
        })
      );
      await openWith(<SuccessStep hash={hash} network={activeNetwork} />);
    });

  return {
    proposal,
    currentAccount,
    network,
    step,
    isExpired,
    isLoading,
    proposalMissing: !proposal,
    requestJson,
    requestJsonError,
    localSignerPkhs,
    unsignedLocalPkhs,
    selectedLocalPkhs: effectiveSelectedLocalPkhs,
    signedCount,
    allSigned,
    passwordOpen,
    setPasswordOpen,
    shareInput,
    shareError: shareError ?? shareInput.error,
    changeShareInput,
    addExternalShare,
    signLocalFromShareStep: selectLocalForSigning,
    toggleLocalSigner,
    goToCollectStep,
    backToShareStep,
    signSelectedLocals,
    submitPassword,
    regenerateRequest,
    submitOperation,
  };
};
