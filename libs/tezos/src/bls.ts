import { InMemorySigner } from "@taquito/signer";
import { TezosToolkit } from "@taquito/taquito";
import {
  PrefixV2,
  b58DecodeAndCheckPrefix,
  b58Encode,
  buf2hex,
  getPkhfromPk,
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

const isValidBlsPublicKey = (publicKey: string): boolean => {
  try {
    b58DecodeAndCheckPrefix(publicKey, [PrefixV2.BLS12_381PublicKey]);
    return true;
  } catch {
    return false;
  }
};

export const isValidBlsSignature = (signature: string): boolean => {
  try {
    b58DecodeAndCheckPrefix(signature, [PrefixV2.BLS12_381Signature]);
    return true;
  } catch {
    return false;
  }
};

/**
 * Verifies a BLS proof of possession with Taquito. When `overridePublicKey` is
 * provided, the proof is checked as signed over that aggregate key instead of
 * the participant's own public key.
 */
export const verifyBlsPossessionProof = (
  publicKey: string,
  proof: string,
  overridePublicKey?: string
): boolean => {
  if (!isValidBlsPublicKey(publicKey) || !isValidBlsSignature(proof)) {
    return false;
  }

  const messagePublicKey = overridePublicKey ?? publicKey;
  if (!isValidBlsPublicKey(messagePublicKey)) {
    return false;
  }

  try {
    const [messageBytes] = b58DecodeAndCheckPrefix(messagePublicKey, [
      PrefixV2.BLS12_381PublicKey,
    ]);
    return verifySignature(messageBytes, publicKey, proof, undefined, true);
  } catch {
    return false;
  }
};

export const aggregateBlsPublicKeys = async (
  participants: BlsParticipantData[],
  network: Network
): Promise<{ address: ImplicitAddress; publicKey: string }> => {
  const response = await getRpc(network).aggregatePublicKeys(
    participants.map(({ publicKey, proof }) => ({ public_key: publicKey, proof }))
  );

  if (
    !response ||
    typeof response.public_key !== "string" ||
    !isValidBlsPublicKey(response.public_key) ||
    !isValidTz4Pkh(response.public_key_hash)
  ) {
    throw new CustomError("Could not aggregate the BLS public keys");
  }

  let publicKeyHash: string;
  try {
    publicKeyHash = getPkhfromPk(response.public_key);
  } catch {
    throw new CustomError("Could not aggregate the BLS public keys");
  }
  if (publicKeyHash !== response.public_key_hash) {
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

  if (!proof || !isValidBlsSignature(proof)) {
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

  if (!signature || !isValidBlsSignature(signature)) {
    throw new CustomError("Could not aggregate the BLS signatures");
  }

  return signature;
};

const BLS12_381_SCALAR_ORDER =
  0x73eda753299d7d483339d80809a1d80553bda402fffe5bfeffffffff00000001n;

const isValidBlsScalar = (bytes: Uint8Array) => {
  const value = bytes.reduce((acc, byte) => (acc << 8n) | BigInt(byte), 0n);
  return value > 0n && value < BLS12_381_SCALAR_ORDER;
};

/**
 * Generates a fresh BLS12-381 secret key using the platform CSPRNG.
 * Random 256-bit candidates outside the valid scalar range are rejected to
 * avoid modulo bias. BLsk encodes the scalar in little-endian order, as
 * expected by Octez and Taquito.
 */
export const generateBlsSecretKey = (): string => {
  const entropy = new Uint8Array(32);
  do {
    globalThis.crypto.getRandomValues(entropy);
  } while (!isValidBlsScalar(entropy));

  return b58Encode(Uint8Array.from(entropy).reverse(), PrefixV2.BLS12_381SecretKey);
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
): boolean => {
  if (!isValidBlsPublicKey(publicKey) || !isValidBlsSignature(signature)) {
    return false;
  }

  try {
    return verifySignature(watermarkedBytes, publicKey, signature);
  } catch {
    return false;
  }
};
