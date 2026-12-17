import { randomBytes } from "node:crypto";

import { InMemorySigner } from "@taquito/signer";
import { PrefixV2, b58Encode } from "@taquito/utils";

// BLS12-381 subgroup order, matching the app's `generateBlsSecretKey`.
const BLS12_381_SCALAR_ORDER =
  0x73eda753299d7d483339d80809a1d80553bda402fffe5bfeffffffff00000001n;

const isValidBlsScalar = (bytes: Uint8Array) => {
  const value = bytes.reduce((acc, byte) => (acc << 8n) | BigInt(byte), 0n);
  return value > 0n && value < BLS12_381_SCALAR_ORDER;
};

const generateBlsSecretKey = (): string => {
  for (;;) {
    const entropy = randomBytes(32);
    if (isValidBlsScalar(entropy)) {
      // BLsk encodes the scalar in little-endian order.
      return b58Encode(Uint8Array.from(entropy).reverse(), PrefixV2.BLS12_381SecretKey);
    }
  }
};

export type Tz4KeyPair = {
  secretKey: string;
  publicKey: string;
  pkh: string;
  proof: string;
};

export const deriveTz4KeyPair = async (secretKey: string): Promise<Tz4KeyPair> => {
  const signer = new InMemorySigner(secretKey);

  return {
    secretKey,
    publicKey: await signer.publicKey(),
    pkh: await signer.publicKeyHash(),
    proof: (await signer.provePossession()).prefixSig,
  };
};

export const generateTz4KeyPair = () => deriveTz4KeyPair(generateBlsSecretKey());
