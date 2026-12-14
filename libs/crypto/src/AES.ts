import { CustomError, differenceInMinutes } from "@amami/utils";
import { buf2hex, hex2Bytes } from "@taquito/utils";

import { AES_MODE } from "./AES_MODE";
import {
  CURRENT_KDF,
  LEGACY_KDF_V1,
  LEGACY_KDF_V2,
  assertSupportedKdf,
  deriveKeyFromPassword,
} from "./KDF";
import { type CipherSpec, type EncryptedData, type KdfSpec } from "./types";
// NIST recommends a salt size of at least 128 bits (16 bytes)
// https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-132.pdf
const SALT_SIZE = 32;

// 12 bytes recommended for iv https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams
// IV should never be reused with the same key
const IV_SIZE = 12;

const CURRENT_CIPHER: CipherSpec = "AES-256-GCM";

export const encrypt = async (data: string, password: string): Promise<EncryptedData> => {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_SIZE));
  const derivedKey = await deriveKeyFromPassword(password, salt, CURRENT_KDF);
  const iv = crypto.getRandomValues(new Uint8Array(IV_SIZE));
  const encrypted = await crypto.subtle.encrypt(
    {
      name: AES_MODE,
      iv,
    },
    derivedKey,
    Buffer.from(data, "utf-8")
  );

  return {
    iv: buf2hex(Buffer.from(iv)),
    salt: buf2hex(Buffer.from(salt)),
    data: buf2hex(Buffer.from(encrypted)),
    kdf: CURRENT_KDF,
    cipher: CURRENT_CIPHER,
  };
};

type DecryptMode = "V1" | "V2";

export const TOO_MANY_ATTEMPTS_ERROR =
  "Too many unsuccessful attempts. Please wait a few minutes before trying again.";

const resolveKdf = (data: EncryptedData, mode: DecryptMode): KdfSpec => {
  // `mode` only applies to legacy blobs that predate the `kdf` field.
  const spec = data.kdf ?? (mode === "V1" ? LEGACY_KDF_V1 : LEGACY_KDF_V2);
  assertSupportedKdf(spec);

  return spec;
};

const SUPPORTED_CIPHERS: readonly string[] = [CURRENT_CIPHER];

const assertSupportedCipher = (data: EncryptedData) => {
  if (data.cipher !== undefined && !SUPPORTED_CIPHERS.includes(data.cipher)) {
    throw new CustomError(`Unsupported cipher: ${data.cipher}`);
  }
};

export const decrypt = async (
  data: EncryptedData,
  password: string,
  mode: DecryptMode = "V2"
): Promise<string> => {
  const { iv, salt, data: encrypted } = data;
  const kdf = resolveKdf(data, mode);
  assertSupportedCipher(data);
  try {
    if (getAttemptsCount() >= 3) {
      const minutesSinceLastAttempt = differenceInMinutes(
        new Date(),
        new Date(localStorage.getItem("failedDecryptTime")!)
      );
      if (minutesSinceLastAttempt < 5) {
        throw new CustomError(TOO_MANY_ATTEMPTS_ERROR);
      }
    }
    const derivedKey = await deriveKeyFromPassword(password, hex2Bytes(salt), kdf);
    const decrypted = await crypto.subtle.decrypt(
      {
        name: AES_MODE,
        iv: new Uint8Array(hex2Bytes(iv)),
      },
      derivedKey,
      new Uint8Array(hex2Bytes(encrypted))
    );
    setAttemptsCount(0);
    localStorage.removeItem("failedDecryptTime");
    return Buffer.from(decrypted).toString("utf-8");
  } catch (err: any) {
    if (err?.message === TOO_MANY_ATTEMPTS_ERROR) {
      throw err;
    }
    setAttemptsCount(getAttemptsCount() + 1);
    localStorage.setItem("failedDecryptTime", new Date().toISOString());
    throw new CustomError("Error decrypting data: Invalid password");
  }
};

const getAttemptsCount = () => Number(localStorage.getItem("passwordAttempts") || 0);
const setAttemptsCount = (count: number) => localStorage.setItem("passwordAttempts", String(count));
