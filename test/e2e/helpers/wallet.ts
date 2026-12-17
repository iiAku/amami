import { deriveKeyFromMnemonic } from "@taquito/signer";

// Test wallet seed. Never commit it: it lives in .env (gitignored).
export const SEED = process.env.E2E_WALLET_SEED ?? "";

export type WalletCurve = "ed25519" | "secp256k1" | "p256";

/**
 * Derives a key pair from the test wallet using the app's default derivation
 * path template (44'/1729'/?'/0').
 */
export const deriveCurveAccount = (curve: WalletCurve, index = 0) =>
  deriveKeyFromMnemonic({
    mnemonic: SEED,
    derivationPath: `44'/1729'/${index}'/0'`,
    curve,
  });

/**
 * Derives the pkh of the n-th ed25519 account of the test wallet, using the
 * app's default derivation path template (44'/1729'/?'/0').
 */
export const derivePkh = (index: number) => deriveCurveAccount("ed25519", index).publicKeyHash;
