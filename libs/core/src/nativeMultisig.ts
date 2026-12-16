import {
  type Network,
  aggregateBlsProofs,
  aggregateBlsSignatures,
  encodeBlsSignedOperation,
  generateHash,
  signBlsMessage,
  verifyBlsOperationSignature,
} from "@amami/tezos";
import { TezosToolkit } from "@taquito/taquito";
import { CustomError } from "@amami/utils";

import { type AccountOperations, type EstimatedAccountOperations } from "./AccountOperations";
import {
  type NativeMultisigAccount,
  type NativeMultisigPendingOperation,
} from "./NativeMultisigTypes";
import { estimateToEstimation } from "./estimateUtils";
import { operationsToBatchParams, operationsToWalletParams } from "./helpers";

type NativeOperations = Extract<AccountOperations, { type: "native_multisig" }>;

const getDetachedToolkit = (network: Network) => new TezosToolkit(network.rpcUrl);

const getIdentity = (account: NativeMultisigAccount) => ({
  pkh: account.address.pkh,
  publicKey: account.publicKey,
  ...(account.proof ? { proof: account.proof } : {}),
});

export const estimateNativeMultisig = async (
  operations: NativeOperations,
  network: Network
): Promise<EstimatedAccountOperations> => {
  const toolkit = getDetachedToolkit(network);
  const chainId = await toolkit.rpc.getChainId();
  const batchParams = operationsToBatchParams(operations);
  const workflow = toolkit.prepareFor(getIdentity(operations.sender));
  const estimates = await workflow.estimate.batch(batchParams as any);

  let revealEstimate;
  if (estimates.length > batchParams.length) {
    revealEstimate = estimateToEstimation(estimates.shift()!);
  }

  return {
    ...operations,
    network,
    chainId,
    estimates: estimates.map(estimateToEstimation),
    revealEstimate,
  };
};

export const createNativeMultisigProposal = async (
  operations: EstimatedAccountOperations,
  network: Network
): Promise<NativeMultisigPendingOperation> => {
  if (operations.type !== "native_multisig") {
    throw new CustomError("Only native multisig operations can create a signing request");
  }

  const toolkit = getDetachedToolkit(network);
  const workflow = toolkit.prepareFor(getIdentity(operations.sender));
  const prepared = await workflow.prepare.batch(operationsToWalletParams(operations) as any);
  const signable = await workflow.toSignable(prepared);

  let expiresAt: number | undefined;
  try {
    const constants = await toolkit.rpc.getConstants({ block: "head" });
    const ttl = constants.max_operations_time_to_live;
    const delay = constants.minimal_block_delay;
    if (ttl !== undefined && delay !== undefined) {
      expiresAt = Date.now() + Number(delay) * ttl * 1000;
    }
  } catch {
    // Expiry metadata is informative; the node validates the branch on inject.
  }

  return {
    id: generateHash().slice(0, 12),
    multisigAddress: operations.sender.address.pkh,
    networkName: network.name,
    operations: operations.operations,
    estimates: operations.estimates,
    revealEstimate: operations.revealEstimate,
    unsignedBytes: signable.unsignedBytes,
    watermarkedBytes: signable.watermarkedBytes,
    branch: prepared.opOb.branch,
    counter: prepared.counter,
    protocol: prepared.opOb.protocol,
    chainId: operations.chainId,
    createdAt: Date.now(),
    expiresAt,
    signatureShares: [],
  };
};

export const signNativeMultisigProposal = async (
  secretKey: string,
  proposal: NativeMultisigPendingOperation
): Promise<string> => signBlsMessage(secretKey, proposal.watermarkedBytes);

export const aggregateNativeMultisigSignature = async (
  account: NativeMultisigAccount,
  proposal: NativeMultisigPendingOperation,
  network: Network
): Promise<string> =>
  aggregateBlsSignatures(
    account.publicKey,
    proposal.watermarkedBytes,
    proposal.signatureShares.map(({ signature }) => signature),
    network
  );

export const aggregateNativeMultisigProof = async (
  account: NativeMultisigAccount,
  proofFragments: string[],
  network: Network
): Promise<string> => aggregateBlsProofs(account.publicKey, proofFragments, network);

export const injectNativeMultisigProposal = async (
  account: NativeMultisigAccount,
  proposal: NativeMultisigPendingOperation,
  aggregateSignature: string,
  network: Network
): Promise<string> => {
  if (
    !verifyBlsOperationSignature(
      proposal.watermarkedBytes,
      account.publicKey,
      aggregateSignature
    )
  ) {
    throw new CustomError("The aggregated signature is not valid for this multisig account");
  }

  const signedBytes = encodeBlsSignedOperation(
    proposal.unsignedBytes,
    aggregateSignature
  );

  return new TezosToolkit(network.rpcUrl).rpc.injectOperation(signedBytes);
};
