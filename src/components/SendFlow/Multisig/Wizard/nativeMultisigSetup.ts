import {
  type NativeMultisigAccount,
  type NativeMultisigMultisigDefinition,
  type NativeMultisigSetup,
  type NativeMultisigSetupStage,
} from "@amami/core";
import { type Network, aggregateBlsPublicKeys } from "@amami/tezos";
import { CustomError } from "@amami/utils";

export const COORDINATOR_STEPS = ["Participants", "Review", "Share", "Proofs", "Ready"];
export const PARTICIPANT_STEPS = ["Account", "Invite", "Fragment", "Complete"];

export const getEffectiveNativeMultisigSetup = (
  account: NativeMultisigAccount,
  networkName: string
): NativeMultisigSetup | undefined => {
  if (account.setup) {
    return account.setup;
  }
  if (!account.proof) {
    return {
      role: "coordinator",
      stage: "collect-proof-fragments",
      networkName,
      chainId: "",
    };
  }
  return undefined;
};

export const getNativeMultisigSetupStart = (
  account: NativeMultisigAccount
): { role: "coordinator" | "participant"; step: number } | undefined => {
  if (account.setup) {
    if (account.setup.role === "coordinator") {
      const stepByStage: Record<NativeMultisigSetupStage, number> = {
        "share-invite": 2,
        "collect-proof-fragments": 3,
        "share-ready": 4,
        "generate-proof-fragment": 0,
        "awaiting-ready": 0,
      };
      return { role: "coordinator", step: stepByStage[account.setup.stage] };
    }
    return {
      role: "participant",
      step: account.setup.stage === "awaiting-ready" ? 3 : 2,
    };
  }
  if (!account.proof) {
    return { role: "coordinator", step: 3 };
  }
  return undefined;
};

export const getNativeMultisigSetupStatus = (
  account: NativeMultisigAccount
):
  | "missing-proof"
  | "incomplete-proof"
  | "waiting-final-proof"
  | "finish-setup"
  | undefined => {
  if (account.setup) {
    if (account.setup.role === "participant") {
      return account.setup.stage === "awaiting-ready"
        ? "waiting-final-proof"
        : "incomplete-proof";
    }
    return account.setup.stage === "share-ready" ? "finish-setup" : "missing-proof";
  }
  if (!account.proof) {
    return "missing-proof";
  }
  return undefined;
};

export const getNativeMultisigSetupStatusLabel = (
  status: NonNullable<ReturnType<typeof getNativeMultisigSetupStatus>>
): string => {
  switch (status) {
    case "missing-proof":
      return "Missing proof";
    case "incomplete-proof":
      return "Incomplete proof";
    case "waiting-final-proof":
      return "Waiting for final proof";
    case "finish-setup":
      return "Finish setup";
  }
};

export const verifyNativeMultisigDefinitionParticipants = async (
  definition: Pick<
    NativeMultisigMultisigDefinition,
    "address" | "publicKey" | "participants"
  >,
  network: Network
): Promise<void> => {
  const aggregated = await aggregateBlsPublicKeys(
    definition.participants.map(({ publicKey, proof }) => ({ publicKey, proof })),
    network
  );
  if (
    aggregated.publicKey !== definition.publicKey ||
    aggregated.address.pkh !== definition.address
  ) {
    throw new CustomError("The multisig key does not match its participants");
  }
};
