import {
  type NativeMultisigAccount,
  type NativeMultisigPendingOperation,
} from "@amami/core";

export const createNativeMultisigSigningRequest = (
  account: NativeMultisigAccount,
  proposal: NativeMultisigPendingOperation
) => ({
  type: "native-multisig-request",
  version: 1,
  id: proposal.id,
  multisigAddress: proposal.multisigAddress,
  multisigPublicKey: account.publicKey,
  networkName: proposal.networkName,
  ...(proposal.chainId ? { chainId: proposal.chainId } : {}),
  participants: account.signers.map(({ pkh }) => pkh),
  watermarkedBytes: proposal.watermarkedBytes,
  unsignedBytes: proposal.unsignedBytes,
  branch: proposal.branch,
  counter: proposal.counter,
  protocol: proposal.protocol,
  createdAt: proposal.createdAt,
  expiresAt: proposal.expiresAt,
  estimates: proposal.estimates,
  revealEstimate: proposal.revealEstimate,
  operations: proposal.operations,
});
