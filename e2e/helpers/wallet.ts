import { deriveKeyFromMnemonic } from "@taquito/signer";

// Test wallet seed. Never commit it: it lives in .env (gitignored).
export const SEED = process.env.E2E_WALLET_SEED ?? "";

/**
 * Derives the pkh of the n-th account of the test wallet, using the app's
 * default derivation path template (44'/1729'/?'/0').
 */
export const derivePkh = (index: number) =>
  deriveKeyFromMnemonic({
    mnemonic: SEED,
    derivationPath: `44'/1729'/${index}'/0'`,
    curve: "ed25519",
  }).publicKeyHash;
