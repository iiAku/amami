import {
  type NativeMultisigAccount,
  type NativeMultisigDecodedSigningRequest,
  type NativeMultisigSignatureSharePacket,
  type SecretKeyAccount,
  createNativeMultisigSignatureShare,
  decodeNativeMultisigSigningRequest,
  isNativeMultisigAccount,
  nativeMultisigAccountFromReady,
  parseNativeMultisigSigningRequest,
} from "@amami/core";
import { type RawPkh, getNetworkChainId, signBlsMessage } from "@amami/tezos";
import { useDynamicModalActions } from "@amami/components";
import {
  multisigsActions,
  useAppDispatch,
  useAsyncActionHandler,
  useGetNextAvailableAccountLabels,
  useGetSecretKey,
  useImplicitAccounts,
  useMultisigAccounts,
  useSelectedNetwork,
} from "@amami/state";
import { CustomError } from "@amami/utils";

import { useState } from "react";

import { useIsExpired } from "../../../../hooks/useIsExpired";
import { verifyNativeMultisigDefinitionParticipants } from "./nativeMultisigSetup";
import { useJsonPacketInput } from "./useJsonPacketInput";

const getErrorMessage = (error: unknown) =>
  error instanceof CustomError ? error.message : "Invalid signing request";

const matchesLocalMultisigDefinition = (
  account: NativeMultisigAccount,
  request: { multisigPublicKey: string; participants: RawPkh[] }
) =>
  account.publicKey === request.multisigPublicKey &&
  account.threshold === account.signers.length &&
  account.signers.length === request.participants.length &&
  account.signers.every(
    (signer, index) => signer.pkh === request.participants[index]
  );

export const useParticipantRequestWizard = (preferredPkh?: RawPkh) => {
  const dispatch = useAppDispatch();
  const implicitAccounts = useImplicitAccounts();
  const multisigAccounts = useMultisigAccounts();
  const getNextAvailableAccountLabels = useGetNextAvailableAccountLabels();
  const getSecretKey = useGetSecretKey();
  const network = useSelectedNetwork();
  const { close } = useDynamicModalActions();
  const { handleAsyncAction, isLoading } = useAsyncActionHandler();

  const [step, setStep] = useState(0);
  const [decodedRequest, setDecodedRequest] =
    useState<NativeMultisigDecodedSigningRequest>();
  const [selectedSignerPkh, setSelectedSignerPkh] = useState<RawPkh>();
  const [signedParticipants, setSignedParticipants] = useState<RawPkh[]>([]);
  const [sharePacket, setSharePacket] = useState<NativeMultisigSignatureSharePacket>();
  const [requestError, setRequestError] = useState<string>();
  const [isChecking, setIsChecking] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const input = useJsonPacketInput(parseNativeMultisigSigningRequest);
  const isExpired = useIsExpired(decodedRequest?.expiresAt);

  const localParticipantAccounts = decodedRequest
    ? implicitAccounts.filter(
        (account): account is SecretKeyAccount =>
          account.type === "secret_key" &&
          account.curve === "bls" &&
          decodedRequest.participants.includes(account.address.pkh)
      )
    : [];
  const matchedSigner = localParticipantAccounts.find(
    account => account.address.pkh === selectedSignerPkh
  );
  const activeSigner =
    matchedSigner ??
    (localParticipantAccounts.length > 0 ? localParticipantAccounts[0] : undefined);
  const activeSignerPkh = activeSigner ? activeSigner.address.pkh : "";
  const otherLocalSigners = localParticipantAccounts.filter(
    account => !signedParticipants.includes(account.address.pkh)
  );
  const multisigAccount = decodedRequest
    ? multisigAccounts.find(
        (account): account is NativeMultisigAccount =>
          isNativeMultisigAccount(account) &&
          account.address.pkh === decodedRequest.multisigAddress
      )
    : undefined;

  const changeRequestInput = (value: string) => {
    setRequestError(undefined);
    input.handleChange(value);
  };

  const continueWithRequest = async () => {
    const parsed = input.parsed;
    if (!parsed) {
      return;
    }
    setRequestError(undefined);
    setIsChecking(true);
    try {
      if (parsed.networkName.toLowerCase() !== network.name.toLowerCase()) {
        throw new CustomError(
          `This signing request is for ${parsed.networkName}. Switch to that network first.`
        );
      }
      const currentChainId = await getNetworkChainId(network).catch(() => {
        throw new CustomError("Could not verify the network chain ID");
      });
      if (currentChainId !== parsed.chainId) {
        throw new CustomError("This signing request is for a different network chain.");
      }
      const decoded = await decodeNativeMultisigSigningRequest(parsed);
      if (decoded.expiresAt <= Date.now()) {
        throw new CustomError("This signing request has expired");
      }
      if (parsed.ready) {
        await verifyNativeMultisigDefinitionParticipants(parsed.ready, network);
      }
      const localAccounts = implicitAccounts.filter(
        account =>
          account.type === "secret_key" &&
          account.curve === "bls" &&
          parsed.participants.includes(account.address.pkh)
      );
      if (localAccounts.length === 0) {
        throw new CustomError(
          "No local tz4 account is a participant in this multisig."
        );
      }
      const existing = multisigAccounts.find(
        (account): account is NativeMultisigAccount =>
          isNativeMultisigAccount(account) && account.address.pkh === parsed.multisigAddress
      );
      if (parsed.ready) {
        if (existing) {
          const sameDefinition =
            existing.publicKey === parsed.ready.publicKey &&
            existing.threshold === parsed.ready.threshold &&
            existing.signers.length === parsed.ready.participants.length &&
            parsed.ready.participants.every(
              (participant, index) =>
                participant.address === existing.signers[index]?.pkh
            );
          if (!sameDefinition) {
            throw new CustomError(
              "The signing request does not match the local multisig."
            );
          }
          if (!existing.proof) {
            dispatch(
              multisigsActions.setNativeMultisigProof({
                pkh: existing.address.pkh,
                proof: parsed.ready.proof,
                setup: null,
              })
            );
          }
        } else {
          const label = getNextAvailableAccountLabels("Native Multisig")[0];
          dispatch(
            multisigsActions.addNativeMultisig(
              nativeMultisigAccountFromReady(parsed.ready, label)
            )
          );
        }
      } else if (!existing) {
        throw new CustomError("Add this multisig first with the invite JSON.");
      } else if (!matchesLocalMultisigDefinition(existing, parsed)) {
        throw new CustomError("The signing request does not match the local multisig.");
      }

      const nextSigner =
        preferredPkh && localAccounts.some(account => account.address.pkh === preferredPkh)
          ? preferredPkh
          : localAccounts[0].address.pkh;
      setSelectedSignerPkh(nextSigner);
      setDecodedRequest(decoded);
      setSignedParticipants([]);
      setSharePacket(undefined);
      setStep(1);
    } catch (error) {
      setRequestError(getErrorMessage(error));
    } finally {
      setIsChecking(false);
    }
  };

  const backToPaste = () => {
    setStep(0);
    setDecodedRequest(undefined);
    setSharePacket(undefined);
    setRequestError(undefined);
  };

  const requestSignature = () => {
    if (!decodedRequest || !activeSignerPkh || isExpired) {
      return;
    }
    setPasswordOpen(true);
  };

  const submitPassword = (password: string) =>
    handleAsyncAction(async () => {
      if (!decodedRequest || !activeSigner) {
        return;
      }
      if (Date.now() > decodedRequest.expiresAt) {
        throw new CustomError("This signing request has expired");
      }
      const secretKey = await getSecretKey(activeSigner, password);
      const signature = await signBlsMessage(secretKey, decodedRequest.watermarkedBytes);
      const packet = createNativeMultisigSignatureShare(
        decodedRequest.requestId,
        activeSigner.address.pkh,
        signature
      );
      setSharePacket(packet);
      setSignedParticipants(previous =>
        previous.includes(activeSigner.address.pkh)
          ? previous
          : [...previous, activeSigner.address.pkh]
      );
      setPasswordOpen(false);
      setStep(2);
    });

  const signAsAnotherParticipant = () => {
    const nextSigner = otherLocalSigners.at(0);
    if (!nextSigner) {
      return;
    }
    setSelectedSignerPkh(nextSigner.address.pkh);
    setStep(1);
  };

  return {
    step,
    decodedRequest,
    multisigAccount,
    localParticipantAccounts,
    activeSignerPkh,
    setSelectedSignerPkh,
    sharePacket,
    shareJson: sharePacket ? JSON.stringify(sharePacket, null, 2) : undefined,
    requestInput: input,
    requestError: requestError ?? input.error,
    changeRequestInput,
    continueWithRequest,
    isChecking,
    isLoading,
    isExpired,
    passwordOpen,
    submitPassword,
    requestSignature,
    backToPaste,
    signAsAnotherParticipant,
    hasAnotherLocalParticipant: otherLocalSigners.length > 0,
    finish: close,
  };
};
