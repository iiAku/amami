import {
  type NativeMultisigDecodedSigningRequest,
  type NativeMultisigSignatureShare,
  type SecretKeyAccount,
  decodeNativeMultisigSigningRequest,
  parseNativeMultisigSigningRequest,
} from "@amami/core";
import { useAsyncActionHandler, useGetSecretKey, useSelectedNetwork } from "@amami/state";
import { getNetworkChainId, signBlsMessage } from "@amami/tezos";
import { CustomError } from "@amami/utils";

import { useState } from "react";

import { useToast } from "../../../hooks/useToast";
import { useIsExpired } from "../../../hooks/useIsExpired";

export const useNativeMultisigSigningRequest = (account: SecretKeyAccount) => {
  const [rawRequest, setRawRequest] = useState("");
  const [request, setRequest] = useState<NativeMultisigDecodedSigningRequest>();
  const [showPassword, setShowPassword] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [share, setShare] = useState<NativeMultisigSignatureShare>();
  const [error, setError] = useState<string>();
  const getSecretKey = useGetSecretKey();
  const network = useSelectedNetwork();
  const toast = useToast();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const isExpired = useIsExpired(request?.expiresAt);

  const handleContinue = async () => {
    setError(undefined);
    setIsChecking(true);

    try {
      const parsed = parseNativeMultisigSigningRequest(rawRequest);
      if (parsed.networkName.toLowerCase() !== network.name.toLowerCase()) {
        throw new CustomError(`This signing request is for ${parsed.networkName}`);
      }
      if (!parsed.participants.includes(account.address.pkh)) {
        throw new CustomError("This account is not a participant in the requested multisig");
      }

      const decoded = await decodeNativeMultisigSigningRequest(parsed);
      if (decoded.chainId) {
        let chainId: string;
        try {
          chainId = await getNetworkChainId(network);
        } catch {
          throw new CustomError("Could not verify the network chain ID");
        }
        if (chainId !== decoded.chainId) {
          throw new CustomError("This signing request is for a different network chain");
        }
      }

      setRequest(decoded);
      setShowPassword(false);
    } catch (error) {
      setError(error instanceof CustomError ? error.message : "Invalid signing request");
    } finally {
      setIsChecking(false);
    }
  };

  const generateShare = (password: string) =>
    handleAsyncAction(async () => {
      if (!request) {
        return;
      }
      if (request.expiresAt !== undefined && Date.now() > request.expiresAt) {
        throw new CustomError("This signing request has expired");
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

  return {
    rawRequest,
    updateRawRequest: (value: string) => {
      setRawRequest(value);
      setError(undefined);
    },
    request,
    error,
    isChecking,
    isExpired,
    network,
    isLoading,
    passwordRequested: showPassword,
    share,
    requestPassword: () => setShowPassword(true),
    clearRequest: () => {
      setRequest(undefined);
      setShowPassword(false);
    },
    handleContinue,
    generateShare,
    copyShare,
  };
};
