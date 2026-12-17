import {
  type ImplicitAccount,
  type NativeMultisigParticipant,
} from "@amami/core";
import { verifyBlsPossessionProof } from "@amami/tezos";
import { getPkhfromPk } from "@taquito/utils";

import { type SignerFormValue } from "./FormValues";

export type NativeMultisigFieldError = {
  index: number;
  field: "publicKey" | "proof";
  message: string;
};

const validateParticipant = (
  signer: SignerFormValue,
  index: number,
  getImplicitAccount: (pkh: string) => ImplicitAccount | undefined,
  participants: NativeMultisigParticipant[],
  errors: NativeMultisigFieldError[]
) => {
  const ownedAccount = getImplicitAccount(signer.val);
  const ownedProof =
    ownedAccount?.type === "secret_key" &&
    ownedAccount.curve === "bls" &&
    ownedAccount.proof
      ? { publicKey: ownedAccount.pk, proof: ownedAccount.proof }
      : undefined;
  const publicKey = ownedProof?.publicKey ?? signer.publicKey?.trim();
  const proof = ownedProof?.proof ?? signer.proof?.trim();

  let publicKeyMatches = false;
  if (!publicKey) {
    errors.push({
      index,
      field: "publicKey",
      message: "Public key is required for external participants",
    });
  } else {
    try {
      publicKeyMatches = getPkhfromPk(publicKey) === signer.val;
    } catch {
      publicKeyMatches = false;
    }
    if (!publicKeyMatches) {
      errors.push({
        index,
        field: "publicKey",
        message: "Public key does not match the participant address",
      });
    }
  }

  let proofMatches = false;
  if (!proof) {
    errors.push({
      index,
      field: "proof",
      message: "Proof of possession is required for external participants",
    });
  } else if (publicKey && publicKeyMatches) {
    proofMatches = verifyBlsPossessionProof(publicKey, proof);
    if (!proofMatches) {
      errors.push({
        index,
        field: "proof",
        message: "Proof of possession is not valid for this participant",
      });
    }
  }

  if (publicKey && proof && publicKeyMatches && proofMatches) {
    participants.push({
      type: "implicit",
      pkh: signer.val,
      publicKey,
      proof,
    });
  }
};

export const getNativeMultisigParticipants = (
  signers: SignerFormValue[],
  getImplicitAccount: (pkh: string) => ImplicitAccount | undefined
) => {
  const participants: NativeMultisigParticipant[] = [];
  const errors: NativeMultisigFieldError[] = [];

  signers.forEach((signer, index) =>
    validateParticipant(signer, index, getImplicitAccount, participants, errors)
  );

  return { participants, errors };
};
