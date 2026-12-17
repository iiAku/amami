import {
  type Account,
  type ImplicitAccount,
  type SecretKeyAccount,
  isNativeMultisigAccount,
} from "@amami/core";

export type LocalBlsSignerAccount = SecretKeyAccount & { curve: "bls" };

export const NATIVE_MULTISIG_SIGN_REQUEST_HINT =
  "Import a tz4 account that is a signer in this multisig to sign requests.";

export const isLocalBlsSignerAccount = (
  account: ImplicitAccount
): account is LocalBlsSignerAccount =>
  account.type === "secret_key" && account.curve === "bls";

export const getLocalNativeMultisigSigners = (
  account: Account,
  implicitAccounts: ImplicitAccount[]
): LocalBlsSignerAccount[] => {
  if (!isNativeMultisigAccount(account)) {
    return [];
  }
  const localByPkh = new Map(
    implicitAccounts
      .filter(isLocalBlsSignerAccount)
      .map(local => [local.address.pkh, local])
  );
  return account.signers.flatMap(signer => {
    const local = localByPkh.get(signer.pkh);
    return local ? [local] : [];
  });
};
