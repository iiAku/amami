import { type Estimation, type ImplicitAddress, type RawPkh } from "@amami/tezos";
import {
  type OperationContentsDelegation,
  type OperationContentsOrigination,
  type OperationContentsReveal,
  type OperationContentsTransaction,
} from "@taquito/rpc";

import { type Operation } from "./Operation";

export type MultisigKind = "contract" | "native";

export type NativeMultisigParticipant = ImplicitAddress & {
  publicKey: string;
  proof: string;
};

export type NativeMultisigAccount = {
  type: "multisig";
  kind: "native";
  scheme: "n-of-n";
  label: string;
  address: ImplicitAddress;
  threshold: number;
  signers: NativeMultisigParticipant[];
  publicKey: string;
  /** Aggregated proof of possession for the multisig account, collected before reveal. */
  proof?: string;
};

export const isNativeMultisigAccount = (account: {
  type: string;
  kind?: string;
}): account is NativeMultisigAccount => account.type === "multisig" && account.kind === "native";

export type NativeMultisigProofRequest = {
  type: "native-multisig-proof-request";
  version: 1;
  multisigAddress: RawPkh;
  multisigPublicKey: string;
  networkName: string;
  chainId?: string;
  participants: RawPkh[];
};

export type NativeMultisigSigningRequest = {
  type: "native-multisig-request";
  version: 1;
  id: string;
  multisigAddress: RawPkh;
  multisigPublicKey: string;
  networkName: string;
  chainId?: string;
  participants: RawPkh[];
  unsignedBytes: string;
  watermarkedBytes: string;
  expiresAt?: number;
};

export type NativeMultisigDecodedOperation =
  | OperationContentsTransaction
  | OperationContentsDelegation
  | OperationContentsReveal
  | OperationContentsOrigination;

export type NativeMultisigDecodedSigningRequest = NativeMultisigSigningRequest & {
  branch: string;
  contents: NativeMultisigDecodedOperation[];
  totalFee: number;
};

export type NativeMultisigSignatureShare = {
  participant: RawPkh;
  signature: string;
};

export type NativeMultisigPendingOperation = {
  id: string;
  multisigAddress: RawPkh;
  networkName: string;
  operations: Operation[];
  estimates: Estimation[];
  revealEstimate?: Estimation;
  unsignedBytes: string;
  watermarkedBytes: string;
  branch: string;
  counter: number;
  protocol: string;
  chainId?: string;
  createdAt: number;
  expiresAt?: number;
  signatureShares: NativeMultisigSignatureShare[];
};
