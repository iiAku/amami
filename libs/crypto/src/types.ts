export type Hex = string;

/**
 * Key derivation parameters stored alongside every encrypted payload so that
 * old blobs can always be decrypted after the current KDF changes.
 */
export type KdfSpec =
  | {
      alg: "pbkdf2-sha256";
      iterations: number;
      /** Legacy V1 quirk: the password was padded/truncated to 32 UTF-8 bytes. */
      passwordPadding?: "pad32";
    }
  | { alg: "pbkdf2-sha512"; iterations: number }
  | { alg: "argon2id"; m: number; t: number; p: number };

export type CipherSpec = "AES-256-GCM";

export type EncryptedData = {
  iv: Hex;
  salt: Hex;
  data: Hex;
  /** Absent on legacy blobs, which default to the V2 parameters. */
  kdf?: KdfSpec;
  /** Absent on legacy blobs, which default to AES-256-GCM. */
  cipher?: CipherSpec;
};

export type AmamiV1Backup = {
  version: string;
  derivationPaths: string[];
  recoveryPhrases: EncryptedData[];
};
