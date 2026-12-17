import { type SecretKeyCurve } from "@amami/core";
import { encrypt } from "@amami/crypto";
import {
  generateBlsSecretKey,
  getBlsProofFromSk,
  getPublicKeyPairFromSk,
  parseImplicitPkh,
} from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { PrefixV2 } from "@taquito/utils";

import { accountsActions } from "../slices/accounts";
import { type AppDispatch } from "../store";

export const isBlsSecretKey = (secretKey: string) =>
  secretKey.startsWith(PrefixV2.BLS12_381EncryptedSecretKey) ||
  secretKey.startsWith(PrefixV2.BLS12_381SecretKey);

export const getCurve = (secretKey: string): SecretKeyCurve => {
  // Support both old and new prefix formats for backward compatibility
  if (
    secretKey.startsWith(PrefixV2.Ed25519EncryptedSeed) ||
    secretKey.startsWith(PrefixV2.Ed25519Seed)
  ) {
    return "ed25519";
  }
  if (
    secretKey.startsWith(PrefixV2.Secp256k1EncryptedSecretKey) ||
    secretKey.startsWith(PrefixV2.Secp256k1SecretKey)
  ) {
    return "secp256k1";
  }
  if (
    secretKey.startsWith(PrefixV2.P256EncryptedSecretKey) ||
    secretKey.startsWith(PrefixV2.P256SecretKey)
  ) {
    return "p256";
  }
  if (isBlsSecretKey(secretKey)) {
    return "bls";
  }
  throw new CustomError("Invalid secret key");
};

export const isEncryptedSecretKeyPrefix = (secretKeyPrefix: string) =>
  secretKeyPrefix.substring(2, 3) === "e";

export const makeSecretKeyAccount = async ({
  secretKey,
  label,
  password,
}: {
  secretKey: string;
  label: string;
  password: string;
}) => {
  const { pk, pkh } = await getPublicKeyPairFromSk(secretKey);
  const curve = getCurve(secretKey);
  const proof = curve === "bls" ? await getBlsProofFromSk(secretKey) : undefined;
  const encryptedSecretKey = await encrypt(secretKey, password);
  const account = {
    type: "secret_key" as const,
    pk,
    label,
    curve,
    address: parseImplicitPkh(pkh),
    ...(proof ? { proof } : {}),
  };

  return {
    account,
    encryptedSecretKey,
  };
};

const saveSecretKeyAccount = (
  dispatch: AppDispatch,
  { account, encryptedSecretKey }: Awaited<ReturnType<typeof makeSecretKeyAccount>>
) => {
  dispatch(accountsActions.addAccount(account));
  dispatch(accountsActions.addSecretKey({ pkh: account.address.pkh, encryptedSecretKey }));
};

export const restoreFromSecretKey =
  ({ secretKey, label, password }: { secretKey: string; label: string; password: string }) =>
    async (dispatch: AppDispatch) => {
      const secretKeyAccount = await makeSecretKeyAccount({
        secretKey,
        label,
        password,
      });
      saveSecretKeyAccount(dispatch, secretKeyAccount);
    };

export const generateBlsAccount =
  ({ label, password }: { label: string; password: string }) =>
    async (dispatch: AppDispatch) => {
      const secretKey = generateBlsSecretKey();
      const secretKeyAccount = await makeSecretKeyAccount({
        secretKey,
        label,
        password,
      });
      saveSecretKeyAccount(dispatch, secretKeyAccount);

      return { account: secretKeyAccount.account, secretKey };
    };
