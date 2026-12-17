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
  /** Visual-only label shared by participant packages; never renames local accounts. */
  label?: string;
};

/** Internal setup state for native multisig wizards. */
export type NativeMultisigSetupStage =
  | "share-invite"
  | "collect-proof-fragments"
  | "share-ready"
  | "generate-proof-fragment"
  | "awaiting-ready";

export type NativeMultisigSetup = {
  role: "coordinator" | "participant";
  stage: NativeMultisigSetupStage;
  networkName: string;
  chainId: string;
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
  /** Persisted wizard progress for an incomplete multisig. */
  setup?: NativeMultisigSetup;
  /** Proof fragments received by the coordinator while collecting setup proof. */
  proofFragments?: Partial<Record<RawPkh, string>>;
};

export const isNativeMultisigAccount = (account: {
  type: string;
  kind?: string;
}): account is NativeMultisigAccount => account.type === "multisig" && account.kind === "native";

export type NativeMultisigParticipantDetails = {
  address: RawPkh;
  publicKey: string;
  proof: string;
  label: string;
};

export type NativeMultisigMultisigDefinition = {
  address: RawPkh;
  publicKey: string;
  participants: NativeMultisigParticipantDetails[];
  threshold: number;
  networkName: string;
  chainId: string;
  label: string;
};

export type NativeMultisigParticipantPacket = NativeMultisigParticipantDetails & {
  type: "native-multisig-participant";
  version: 1;
};

export type NativeMultisigInvite = NativeMultisigMultisigDefinition & {
  type: "native-multisig-invite";
  version: 1;
};

export type NativeMultisigReady = NativeMultisigMultisigDefinition & {
  type: "native-multisig-ready";
  version: 1;
  proof: string;
};

export type NativeMultisigProofFragment = {
  type: "native-multisig-proof-fragment";
  version: 1;
  multisigAddress: RawPkh;
  participant: RawPkh;
  signature: string;
};

export type NativeMultisigSigningRequest = {
  type: "native-multisig-request";
  version: 1;
  requestId: string;
  multisigAddress: RawPkh;
  multisigPublicKey: string;
  participants: RawPkh[];
  operations: Operation[];
  estimates: Estimation[];
  revealEstimate?: Estimation;
  unsignedBytes: string;
  watermarkedBytes: string;
  branch: string;
  counter: number;
  protocol: string;
  networkName: string;
  chainId: string;
  createdAt: number;
  expiresAt: number;
  ready?: NativeMultisigReady;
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
  requestId: string;
  participant: RawPkh;
  signature: string;
};

export type NativeMultisigSignatureSharePacket = NativeMultisigSignatureShare & {
  type: "native-multisig-signature-share";
  version: 1;
};

export type NativeMultisigProposalStage = "share-request" | "collect-signatures";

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
  /** Persisted coordinator wizard stage for resuming a pending request. */
  wizardStage?: NativeMultisigProposalStage;
};
