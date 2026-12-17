import crypto from "crypto";

import { CustomError } from "@amami/utils";
import TransportWebUSB from "@ledgerhq/hw-transport-webusb";
import { DerivationType, LedgerSigner } from "@taquito/ledger-signer";
import { Parser } from "@taquito/michel-codec";
import { type Curves, InMemorySigner } from "@taquito/signer";
import { TezosToolkit } from "@taquito/taquito";
import { PrefixV2, getPkhfromPk } from "@taquito/utils";

import { FakeSigner } from "./fakeSigner";
import {
  type Network,
  type PublicKeyPair,
  type RawPkh,
  type SignerConfig,
} from "./types";

export const SIGNER_MISMATCH_ERROR =
  "The signing key does not match the selected account.";

export const assertPkhMatches = (expectedPkh: RawPkh, actualPkh: RawPkh) => {
  if (expectedPkh !== actualPkh) {
    throw new CustomError(SIGNER_MISMATCH_ERROR);
  }
};

export const assertSignerPkh = async (
  signer: { publicKeyHash: () => Promise<string> },
  expectedPkh: RawPkh
) => {
  assertPkhMatches(expectedPkh, await signer.publicKeyHash());
};

/**
 * Generates a unique fingerprint for a seed phrase group.
 *
 * The full hash is stored in the state. The UI shortens it for display.
 * The random nonce avoids collisions when two fingerprints are generated in
 * the same millisecond.
 */
export const generateHash = (): string => {
  const nonce = crypto.randomBytes(16).toString("hex");
  const utf8 = new TextEncoder().encode(`${Date.now()}-${nonce}`);
  const hash = crypto.createHash("sha256").update(utf8).digest("hex");

  return hash;
};

export const SUPPORTED_CURVES = ["ed25519", "secp256k1", "p256"] as const;
export type SupportedCurve = (typeof SUPPORTED_CURVES)[number];

const CURVE_PKH_PREFIXES: Record<SupportedCurve, string> = {
  ed25519: PrefixV2.Ed25519PublicKeyHash,
  secp256k1: PrefixV2.Secp256k1PublicKeyHash,
  p256: PrefixV2.P256PublicKeyHash,
};

export const assertPkhMatchesCurve = (pkh: RawPkh, curve: SupportedCurve) => {
  if (!pkh.startsWith(CURVE_PKH_PREFIXES[curve])) {
    throw new CustomError(`The account address does not match the ${curve} curve.`);
  }
};

export const assertPublicKeyMatchesPkh = (pk: string, pkh: RawPkh) => {
  let derivedPkh: string;
  try {
    derivedPkh = getPkhfromPk(pk);
  } catch {
    throw new CustomError("Invalid public key returned by the Ledger device.");
  }

  if (derivedPkh !== pkh) {
    throw new CustomError("The public key does not match the account address.");
  }
};

export const curveToDerivationType = (curve: Curves): DerivationType => {
  switch (curve) {
    case "ed25519":
      return DerivationType.ED25519;
    case "secp256k1":
      return DerivationType.SECP256K1;
    case "p256":
      return DerivationType.P256;
    case "bip25519":
      throw new CustomError("bip25519 is not supported in Tezos");
  }
};

export const makeSigner = async (config: SignerConfig) => {
  switch (config.type) {
    case "mnemonic":
    case "secret_key":
      return new InMemorySigner(config.secretKey);
    case "ledger": {
      // Close existing connections to be able to re-initiate
      const devices = await TransportWebUSB.list();
      for (let i = 0; i < devices.length; i++) {
        devices[i].close();
      }
      const transport = await TransportWebUSB.create();
      const signer = new LedgerSigner(
        transport,
        config.account.derivationPath,
        false, // PK Verification not needed
        curveToDerivationType(config.account.curve)
      );

      return signer;
    }
    case "fake":
      return new FakeSigner(config.signer.pk, config.signer.address.pkh, config.signer.proof);
  }
};

export const makeToolkit = async (config: SignerConfig) => {
  const toolkit = new TezosToolkit(config.network.rpcUrl);
  const signer = await makeSigner(config);
  toolkit.setSignerProvider(signer);

  return toolkit;
};

export const getPublicKeyPairFromSk = async (sk: string): Promise<PublicKeyPair> => {
  const signer = new InMemorySigner(sk);

  return { pk: await signer.publicKey(), pkh: await signer.publicKeyHash() };
};

export const derivePublicKeyPair = async (
  mnemonic: string,
  derivationPath: string,
  curve: Curves
): Promise<PublicKeyPair> =>
  deriveSecretKey(mnemonic, derivationPath, curve).then(getPublicKeyPairFromSk);

export const deriveSecretKey = (mnemonic: string, derivationPath: string, curve: Curves) =>
  InMemorySigner.fromMnemonic({
    mnemonic,
    derivationPath,
    curve,
  }).secretKey();

export const getNetworkChainId = async (network: Network): Promise<string> =>
  new TezosToolkit(network.rpcUrl).rpc.getChainId();

export const isValidMichelson = (object: any): boolean => {
  try {
    new Parser().parseJSON(object);

    return true;
  } catch {
    return false;
  }
};

export const getLedgerPublicKeyPair = async (
  derivationPath: string,
  curve: Curves
): Promise<PublicKeyPair> => {
  // Ledger's Tezos app requires hardened path components and receives the curve
  // as the APDU derivation type (P2). Keeping prompt=true makes the device ask
  // the user to confirm the exported public key.
  const transport = await TransportWebUSB.create();

  try {
    const ledgerSigner = new LedgerSigner(
      transport,
      derivationPath,
      true,
      curveToDerivationType(curve)
    );
    const pk = await ledgerSigner.publicKey();
    const pkh = await ledgerSigner.publicKeyHash();

    return { pk, pkh };
  } finally {
    await transport.close();
  }
};

export const getIPFSurl = (ipfsPath?: string) =>
  ipfsPath?.replace("ipfs://", "https://ipfs.fileship.xyz/");

// todo: test
export const decryptSecretKey = async (secretKey: string, password: string) => {
  try {
    const signer = await InMemorySigner.fromSecretKey(secretKey.trim(), password);

    return await signer.secretKey();
  } catch (error: any) {
    const message = error.message || "";

    // if the password doesn't match taquito throws this error
    if (message.includes("can't decrypt secret key")) {
      throw new CustomError("Key-password pair is invalid");
    }

    if (message.includes("Invalid private key")) {
      throw new CustomError("Invalid secret key: checksum doesn't match");
    }

    throw new CustomError(error.message);
  }
};
