import { type RawPkh } from "@amami/tezos";

export type SignerFormValue = {
  val: RawPkh;
  publicKey?: string;
  proof?: string;
};

export type FormValues = {
  name: string;
  sender: RawPkh; // Fee payer (contract multisig only)
  signers: SignerFormValue[];
  threshold: number;
};
