import {
  type Estimation,
  type RawPkh,
  isValidBlsSignature,
  isValidTz4Pkh,
  parseImplicitPkh,
  verifyBlsOperationSignature,
  verifyBlsPossessionProof,
} from "@amami/tezos";
import { getPkhfromPk } from "@taquito/utils";
import { CustomError } from "@amami/utils";

import {
  type NativeMultisigAccount,
  type NativeMultisigInvite,
  type NativeMultisigMultisigDefinition,
  type NativeMultisigParticipant,
  type NativeMultisigParticipantDetails,
  type NativeMultisigParticipantPacket,
  type NativeMultisigPendingOperation,
  type NativeMultisigProofFragment,
  type NativeMultisigReady,
  type NativeMultisigSetup,
  type NativeMultisigSignatureShare,
  type NativeMultisigSignatureSharePacket,
  type NativeMultisigSigningRequest,
} from "./NativeMultisigTypes";
import { type Operation } from "./Operation";

const OPERATION_TYPES = new Set([
  "tez",
  "fa1.2",
  "fa2",
  "delegation",
  "undelegation",
  "contract_origination",
  "contract_call",
  "stake",
  "unstake",
  "finalize_unstake",
]);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const parseJsonObject = (raw: string, errorMessage: string): Record<string, unknown> => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new CustomError(errorMessage);
  }
  if (!isObject(parsed)) {
    throw new CustomError(errorMessage);
  }
  return parsed;
};

const requireString = (value: unknown, message: string): string => {
  if (typeof value !== "string" || !value.trim()) {
    throw new CustomError(message);
  }
  return value.trim();
};

const requireTz4 = (value: unknown, message: string): RawPkh => {
  const address = requireString(value, message);
  if (!isValidTz4Pkh(address)) {
    throw new CustomError(message);
  }
  return address;
};

const requirePositiveNumber = (value: unknown, message: string): number => {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new CustomError(message);
  }
  return value;
};

const parsePublicKey = (value: unknown, message: string): string => {
  const publicKey = requireString(value, message);
  try {
    getPkhfromPk(publicKey);
  } catch {
    throw new CustomError(message);
  }
  return publicKey;
};

const parseParticipantDetails = (
  value: unknown,
  context: string
): NativeMultisigParticipantDetails => {
  if (!isObject(value)) {
    throw new CustomError(`The ${context} is invalid`);
  }
  const address = requireTz4(
    value.address,
    `The ${context} has an invalid tz4 address`
  );
  const publicKey = parsePublicKey(
    value.publicKey,
    `The ${context} has an invalid public key`
  );
  const proof = requireString(
    value.proof,
    `The ${context} has an invalid proof of possession`
  );
  const label = requireString(value.label, `The ${context} has an invalid label`);
  if (getPkhfromPk(publicKey) !== address) {
    throw new CustomError(`The ${context} public key does not match its tz4 address`);
  }
  if (!verifyBlsPossessionProof(publicKey, proof)) {
    throw new CustomError(`The ${context} proof of possession is not valid`);
  }
  return { address, publicKey, proof, label };
};

const parseDefinition = (
  value: Record<string, unknown>,
  context: string
): NativeMultisigMultisigDefinition => {
  const address = requireTz4(value.address, `The ${context} has an invalid tz4 address`);
  const publicKey = parsePublicKey(
    value.publicKey,
    `The ${context} has an invalid public key`
  );
  if (getPkhfromPk(publicKey) !== address) {
    throw new CustomError(`The ${context} public key does not match its tz4 address`);
  }
  if (!Array.isArray(value.participants) || value.participants.length < 2) {
    throw new CustomError(`The ${context} has invalid participants`);
  }
  const participants = value.participants.map(participant =>
    parseParticipantDetails(participant, "multisig participant")
  );
  if (new Set(participants.map(participant => participant.address)).size !== participants.length) {
    throw new CustomError(`The ${context} has duplicate participants`);
  }
  const threshold = value.threshold;
  if (typeof threshold !== "number" || !Number.isInteger(threshold) || threshold < 2) {
    throw new CustomError(`The ${context} has an invalid threshold`);
  }
  if (threshold !== participants.length) {
    throw new CustomError(`The ${context} requires every participant to sign`);
  }
  const networkName = requireString(
    value.networkName,
    `The ${context} has an invalid network`
  );
  const chainId = requireString(value.chainId, `The ${context} has an invalid chain ID`);
  const label = requireString(value.label, `The ${context} has an invalid label`);

  return {
    address,
    publicKey,
    participants,
    threshold,
    networkName,
    chainId,
    label,
  };
};

const assertEnvelope = (
  value: Record<string, unknown>,
  type: string,
  errorMessage: string
) => {
  if (value.type !== type || value.version !== 1) {
    throw new CustomError(errorMessage);
  }
};

export const parseNativeMultisigParticipant = (
  raw: string
): NativeMultisigParticipantPacket => {
  const value = parseJsonObject(raw, "Paste a valid participant package JSON");
  assertEnvelope(value, "native-multisig-participant", "Unsupported participant package JSON");
  return {
    type: "native-multisig-participant",
    version: 1,
    ...parseParticipantDetails(value, "participant package"),
  };
};

export const parseNativeMultisigInvite = (raw: string): NativeMultisigInvite => {
  const value = parseJsonObject(raw, "Paste a valid multisig invite JSON");
  assertEnvelope(value, "native-multisig-invite", "Unsupported multisig invite JSON");
  return {
    type: "native-multisig-invite",
    version: 1,
    ...parseDefinition(value, "multisig invite"),
  };
};

export const parseNativeMultisigReady = (raw: string): NativeMultisigReady => {
  const value = parseJsonObject(raw, "Paste a valid multisig ready JSON");
  return parseReadyValue(value);
};

const parseReadyValue = (value: unknown): NativeMultisigReady => {
  if (!isObject(value)) {
    throw new CustomError("The multisig ready package is invalid");
  }
  assertEnvelope(value, "native-multisig-ready", "Unsupported multisig ready JSON");
  const definition = parseDefinition(value, "multisig ready package");
  const proof = requireString(
    value.proof,
    "The multisig ready package has an invalid proof"
  );
  if (!verifyBlsPossessionProof(definition.publicKey, proof)) {
    throw new CustomError("The aggregated proof is not valid for this multisig");
  }
  return {
    type: "native-multisig-ready",
    version: 1,
    ...definition,
    proof,
  };
};

export const parseNativeMultisigProofFragment = (
  raw: string
): NativeMultisigProofFragment => {
  const value = parseJsonObject(raw, "Paste a valid proof fragment JSON");
  assertEnvelope(
    value,
    "native-multisig-proof-fragment",
    "Unsupported proof fragment JSON"
  );
  const multisigAddress = requireTz4(
    value.multisigAddress,
    "The proof fragment has an invalid multisig address"
  );
  const participant = requireTz4(
    value.participant,
    "The proof fragment has an invalid participant"
  );
  const signature = requireString(
    value.signature,
    "The proof fragment has an invalid signature"
  );
  if (!isValidBlsSignature(signature)) {
    throw new CustomError("The proof fragment is not a valid BLS signature");
  }
  return {
    type: "native-multisig-proof-fragment",
    version: 1,
    multisigAddress,
    participant,
    signature,
  };
};

export const parseNativeMultisigSignatureShare = (
  raw: string
): NativeMultisigSignatureSharePacket => {
  const value = parseJsonObject(raw, "Paste a valid signature share JSON");
  assertEnvelope(
    value,
    "native-multisig-signature-share",
    "Unsupported signature share JSON"
  );
  const requestId = requireString(
    value.requestId,
    "The signature share has an invalid request ID"
  );
  const participant = requireTz4(
    value.participant,
    "The signature share has an invalid participant"
  );
  const signature = requireString(
    value.signature,
    "The signature share has an invalid signature"
  );
  if (!isValidBlsSignature(signature)) {
    throw new CustomError("The signature share is not a valid BLS signature");
  }
  return {
    type: "native-multisig-signature-share",
    version: 1,
    requestId,
    participant,
    signature,
  };
};

const parseEstimation = (value: unknown, message: string): Estimation => {
  if (!isObject(value)) {
    throw new CustomError(message);
  }
  const { storageLimit, gasLimit, fee } = value;
  if (
    typeof storageLimit !== "number" ||
    !Number.isFinite(storageLimit) ||
    storageLimit < 0 ||
    typeof gasLimit !== "number" ||
    !Number.isFinite(gasLimit) ||
    gasLimit < 0 ||
    typeof fee !== "number" ||
    !Number.isFinite(fee) ||
    fee < 0
  ) {
    throw new CustomError(message);
  }
  return { storageLimit, gasLimit, fee };
};

const parseRequestOperations = (value: unknown): Operation[] => {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every(
      operation =>
        isObject(operation) &&
        typeof operation.type === "string" &&
        OPERATION_TYPES.has(operation.type)
    )
  ) {
    throw new CustomError("The signing request has invalid operations");
  }
  return value as Operation[];
};

export const parseNativeMultisigSigningRequest = (
  raw: string
): NativeMultisigSigningRequest => {
  const value = parseJsonObject(raw, "Paste a valid signing request JSON");
  assertEnvelope(value, "native-multisig-request", "Unsupported signing request");
  const requestId = requireString(
    value.requestId,
    "The signing request has an invalid ID"
  );
  const multisigAddress = requireTz4(
    value.multisigAddress,
    "The signing request has an invalid multisig address"
  );
  const multisigPublicKey = parsePublicKey(
    value.multisigPublicKey,
    "The signing request has an invalid multisig public key"
  );
  if (getPkhfromPk(multisigPublicKey) !== multisigAddress) {
    throw new CustomError("The signing request public key does not match the multisig address");
  }
  if (!Array.isArray(value.participants) || value.participants.length < 2) {
    throw new CustomError("The signing request has invalid participants");
  }
  const participants = value.participants.map(participant =>
    requireTz4(participant, "The signing request has invalid participants")
  );
  if (new Set(participants).size !== participants.length) {
    throw new CustomError("The signing request has duplicate participants");
  }
  const networkName = requireString(value.networkName, "The signing request has an invalid network");
  const chainId = requireString(value.chainId, "The signing request has an invalid chain ID");
  const unsignedBytes = requireString(
    value.unsignedBytes,
    "The signing request has invalid unsigned bytes"
  );
  if (!/^(?:[0-9a-fA-F]{2})+$/.test(unsignedBytes)) {
    throw new CustomError("The signing request has invalid unsigned bytes");
  }
  const watermarkedBytes = requireString(
    value.watermarkedBytes,
    "The signing request has invalid watermarked bytes"
  );
  if (watermarkedBytes.toLowerCase() !== `03${unsignedBytes.toLowerCase()}`) {
    throw new CustomError("The signing request watermarked bytes do not match its unsigned bytes");
  }
  const branch = requireString(value.branch, "The signing request has an invalid branch");
  const protocol = requireString(value.protocol, "The signing request has an invalid protocol");
  const counter = value.counter;
  if (typeof counter !== "number" || !Number.isFinite(counter) || counter < 0) {
    throw new CustomError("The signing request has an invalid counter");
  }
  const createdAt = requirePositiveNumber(
    value.createdAt,
    "The signing request has an invalid creation timestamp"
  );
  const expiresAt = requirePositiveNumber(
    value.expiresAt,
    "The signing request has an invalid expiry"
  );
  if (expiresAt <= createdAt) {
    throw new CustomError("The signing request has an invalid expiry");
  }
  const operations = parseRequestOperations(value.operations);
  if (!Array.isArray(value.estimates) || value.estimates.length !== operations.length) {
    throw new CustomError("The signing request has invalid estimates");
  }
  const estimates = value.estimates.map(estimate =>
    parseEstimation(estimate, "The signing request has invalid estimates")
  );
  const revealEstimate =
    value.revealEstimate === undefined
      ? undefined
      : parseEstimation(
          value.revealEstimate,
          "The signing request has an invalid reveal estimate"
        );

  let ready: NativeMultisigReady | undefined;
  if (value.ready !== undefined) {
    ready = parseReadyValue(value.ready);
    if (
      ready.address !== multisigAddress ||
      ready.publicKey !== multisigPublicKey ||
      ready.networkName !== networkName ||
      ready.chainId !== chainId ||
      ready.participants.length !== participants.length ||
      ready.participants.some((participant, index) => participant.address !== participants[index])
    ) {
      throw new CustomError("The embedded multisig ready package does not match the signing request");
    }
  }

  return {
    type: "native-multisig-request",
    version: 1,
    requestId,
    multisigAddress,
    multisigPublicKey,
    participants,
    operations,
    estimates,
    ...(revealEstimate ? { revealEstimate } : {}),
    unsignedBytes: unsignedBytes.toLowerCase(),
    watermarkedBytes: watermarkedBytes.toLowerCase(),
    branch,
    counter,
    protocol,
    networkName,
    chainId,
    createdAt,
    expiresAt,
    ...(ready ? { ready } : {}),
  };
};

export const createNativeMultisigParticipant = (
  participant: NativeMultisigParticipant
): NativeMultisigParticipantPacket => ({
  type: "native-multisig-participant",
  version: 1,
  address: participant.pkh,
  publicKey: participant.publicKey,
  proof: participant.proof,
  label: participant.label?.trim() || participant.pkh,
});

const createParticipantDetails = (
  participant: NativeMultisigParticipant
): NativeMultisigParticipantDetails => ({
  address: participant.pkh,
  publicKey: participant.publicKey,
  proof: participant.proof,
  label: participant.label?.trim() || participant.pkh,
});

const createDefinition = (
  account: NativeMultisigAccount,
  {
    networkName,
    chainId,
    label = account.label,
  }: { networkName: string; chainId: string; label?: string }
): NativeMultisigMultisigDefinition => {
  if (account.signers.length < 2) {
    throw new CustomError("A native multisig needs at least two participants");
  }
  if (account.threshold !== account.signers.length) {
    throw new CustomError("Only N-of-N native multisigs are supported");
  }
  const network = requireString(networkName, "The multisig needs a network");
  const chain = requireString(chainId, "The multisig needs a chain ID");
  const displayLabel = requireString(label, "The multisig needs a label");
  return {
    address: account.address.pkh,
    publicKey: account.publicKey,
    participants: account.signers.map(createParticipantDetails),
    threshold: account.threshold,
    networkName: network,
    chainId: chain,
    label: displayLabel,
  };
};

export const createNativeMultisigInvite = (
  account: NativeMultisigAccount,
  options: { networkName: string; chainId: string; label?: string }
): NativeMultisigInvite => ({
  type: "native-multisig-invite",
  version: 1,
  ...createDefinition(account, options),
});

export const createNativeMultisigReady = (
  account: NativeMultisigAccount,
  options: { networkName: string; chainId: string; label?: string }
): NativeMultisigReady => {
  if (!account.proof) {
    throw new CustomError("The multisig proof is not available yet");
  }
  return {
    type: "native-multisig-ready",
    version: 1,
    ...createDefinition(account, options),
    proof: account.proof,
  };
};

export const createNativeMultisigProofFragment = (
  account: NativeMultisigAccount,
  participant: RawPkh,
  signature: string
): NativeMultisigProofFragment => {
  if (!account.signers.some(signer => signer.pkh === participant)) {
    throw new CustomError("The proof fragment belongs to an unknown participant");
  }
  if (!isValidBlsSignature(signature)) {
    throw new CustomError("The proof fragment is not a valid BLS signature");
  }
  return {
    type: "native-multisig-proof-fragment",
    version: 1,
    multisigAddress: account.address.pkh,
    participant,
    signature,
  };
};

export const createNativeMultisigSigningRequest = (
  account: NativeMultisigAccount,
  proposal: NativeMultisigPendingOperation
): NativeMultisigSigningRequest => {
  if (!proposal.chainId) {
    throw new CustomError("The signing request is missing the network chain ID");
  }
  if (proposal.expiresAt === undefined) {
    throw new CustomError("The signing request is missing its expiry");
  }
  const ready = account.proof
    ? createNativeMultisigReady(account, {
        networkName: proposal.networkName,
        chainId: proposal.chainId,
        label: account.label,
      })
    : undefined;

  return {
    type: "native-multisig-request",
    version: 1,
    requestId: proposal.id,
    multisigAddress: account.address.pkh,
    multisigPublicKey: account.publicKey,
    participants: account.signers.map(signer => signer.pkh),
    operations: proposal.operations,
    estimates: proposal.estimates,
    ...(proposal.revealEstimate ? { revealEstimate: proposal.revealEstimate } : {}),
    unsignedBytes: proposal.unsignedBytes,
    watermarkedBytes: proposal.watermarkedBytes,
    branch: proposal.branch,
    counter: proposal.counter,
    protocol: proposal.protocol,
    networkName: proposal.networkName,
    chainId: proposal.chainId,
    createdAt: proposal.createdAt,
    expiresAt: proposal.expiresAt,
    ...(ready ? { ready } : {}),
  };
};

export const createNativeMultisigSignatureShare = (
  requestId: string,
  participant: RawPkh,
  signature: string
): NativeMultisigSignatureSharePacket => ({
  type: "native-multisig-signature-share",
  version: 1,
  requestId,
  participant,
  signature,
});

export const verifyNativeMultisigProofFragment = (
  fragment: NativeMultisigProofFragment,
  account: NativeMultisigAccount
): NativeMultisigProofFragment => {
  if (fragment.multisigAddress !== account.address.pkh) {
    throw new CustomError("The proof fragment belongs to another multisig");
  }
  const signer = account.signers.find(signer => signer.pkh === fragment.participant);
  if (!signer) {
    throw new CustomError("The proof fragment belongs to an unknown participant");
  }
  if (!verifyBlsPossessionProof(signer.publicKey, fragment.signature, account.publicKey)) {
    throw new CustomError("The proof fragment is not valid for this multisig");
  }
  return fragment;
};

export const verifyNativeMultisigSignatureShare = (
  share: NativeMultisigSignatureShare,
  account: NativeMultisigAccount,
  proposal: NativeMultisigPendingOperation,
  now = Date.now()
): NativeMultisigSignatureShare => {
  if (share.requestId !== proposal.id) {
    throw new CustomError("The signature share belongs to another signing request");
  }
  if (proposal.expiresAt !== undefined && now > proposal.expiresAt) {
    throw new CustomError("The signing request has expired");
  }
  const signer = account.signers.find(signer => signer.pkh === share.participant);
  if (!signer) {
    throw new CustomError("The signature share belongs to an unknown participant");
  }
  if (!verifyBlsOperationSignature(proposal.watermarkedBytes, signer.publicKey, share.signature)) {
    throw new CustomError("The signature share is not valid for this signing request");
  }
  return share;
};

const signersFromParticipants = (
  participants: NativeMultisigParticipantDetails[]
): NativeMultisigParticipant[] =>
  participants.map(participant => ({
    type: "implicit",
    pkh: participant.address,
    publicKey: participant.publicKey,
    proof: participant.proof,
    label: participant.label,
  }));

const buildAccountFromDefinition = (
  definition: NativeMultisigMultisigDefinition,
  label: string,
  proof?: string,
  setup?: NativeMultisigSetup
): NativeMultisigAccount => ({
  type: "multisig",
  kind: "native",
  scheme: "n-of-n",
  label,
  address: parseImplicitPkh(definition.address),
  threshold: definition.threshold,
  signers: signersFromParticipants(definition.participants),
  publicKey: definition.publicKey,
  ...(proof ? { proof } : {}),
  ...(setup ? { setup } : {}),
});

export const nativeMultisigAccountFromInvite = (
  invite: NativeMultisigInvite,
  label: string,
  setup?: NativeMultisigSetup
): NativeMultisigAccount => buildAccountFromDefinition(invite, label, undefined, setup);

export const nativeMultisigAccountFromReady = (
  ready: NativeMultisigReady,
  label: string,
  setup?: NativeMultisigSetup
): NativeMultisigAccount =>
  buildAccountFromDefinition(ready, label, ready.proof, setup);
