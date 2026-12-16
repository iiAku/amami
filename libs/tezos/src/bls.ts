import { InMemorySigner } from "@taquito/signer";
import { TezosToolkit } from "@taquito/taquito";
import {
  PrefixV2,
  b58DecodeAndCheckPrefix,
  buf2hex,
  verifySignature,
} from "@taquito/utils";
import { CustomError } from "@amami/utils";

import { isValidTz4Pkh, parseImplicitPkh } from "./Address";
import { type ImplicitAddress, type Network } from "./types";

export type BlsParticipantData = {
  publicKey: string;
  proof: string;
};

const getRpc = (network: Network) => new TezosToolkit(network.rpcUrl).rpc;

export const aggregateBlsPublicKeys = async (
  participants: BlsParticipantData[],
  network: Network
): Promise<{ address: ImplicitAddress; publicKey: string }> => {
  const response = await getRpc(network).aggregatePublicKeys(
    participants.map(({ publicKey, proof }) => ({ public_key: publicKey, proof }))
  );

  if (!response || !isValidTz4Pkh(response.public_key_hash)) {
    throw new CustomError("Could not aggregate the BLS public keys");
  }

  return {
    address: parseImplicitPkh(response.public_key_hash),
    publicKey: response.public_key,
  };
};

export const aggregateBlsProofs = async (
  publicKey: string,
  proofs: string[],
  network: Network
): Promise<string> => {
  const rpc = getRpc(network);
  if (!rpc.aggregateProofs) {
    throw new CustomError("The configured RPC node does not support BLS proof aggregation");
  }

  const proof = await rpc.aggregateProofs({ public_key: publicKey, proofs });

  if (!proof) {
    throw new CustomError("Could not aggregate the BLS proofs of possession");
  }

  return proof;
};

export const aggregateBlsSignatures = async (
  publicKey: string,
  message: string,
  signatureShares: string[],
  network: Network
): Promise<string> => {
  const signature = await getRpc(network).aggregateSignatures({
    public_key: publicKey,
    message,
    signature_shares: signatureShares,
  });

  if (!signature) {
    throw new CustomError("Could not aggregate the BLS signatures");
  }

  return signature;
};

/** Sign a hex message using a BLS key through Taquito. */
export const signBlsMessage = async (secretKey: string, messageHex: string): Promise<string> => {
  const signer = new InMemorySigner(secretKey);

  return (await signer.sign(messageHex)).prefixSig;
};

/** Generate a proof of possession with Taquito, optionally over an aggregate key. */
export const proveBlsPossession = async (
  secretKey: string,
  overridePublicKey?: string
): Promise<string> => {
  const signer = new InMemorySigner(secretKey);

  return (await signer.provePossession(overridePublicKey)).prefixSig;
};

/**
 * Wrap the aggregate BLS signature in the manager operation envelope. The
 * signature itself and its verification are delegated to Taquito.
 */
export const encodeBlsSignedOperation = (unsignedBytes: string, signature: string): string => {
  const [signatureBytes] = b58DecodeAndCheckPrefix(signature, [
    PrefixV2.BLS12_381Signature,
  ]);

  return `${unsignedBytes}ff03${buf2hex(signatureBytes)}`;
};

export const verifyBlsOperationSignature = (
  watermarkedBytes: string,
  publicKey: string,
  signature: string
): boolean => verifySignature(watermarkedBytes, publicKey, signature);
