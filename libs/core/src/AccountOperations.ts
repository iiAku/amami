import { type Estimation, type Network } from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { BigNumber } from "bignumber.js";

import { type NativeMultisigAccount, isNativeMultisigAccount } from "./NativeMultisigTypes";
import { type Account, type ImplicitAccount, type MultisigAccount } from "./Account";
import { type Operation } from "./Operation";

type ProposalOperations = {
  type: "proposal";
  operations: Operation[];
  sender: MultisigAccount;
  signer: ImplicitAccount;
};

export type ImplicitOperations = {
  type: "implicit";
  operations: Operation[];
  sender: ImplicitAccount;
  signer: ImplicitAccount; // must be the same as sender
};

export type NativeMultisigOperations = {
  type: "native_multisig";
  operations: Operation[];
  sender: NativeMultisigAccount;
};

export type AccountOperations = ProposalOperations | ImplicitOperations | NativeMultisigOperations;

export const getOperationSigner = (operations: AccountOperations): ImplicitAccount | undefined =>
  operations.type === "native_multisig" ? undefined : operations.signer;
export type EstimatedAccountOperations = AccountOperations & {
  estimates: Estimation[];
  network?: Network;
  chainId?: string;
  // for some operations taquito automatically adds a reveal operation
  // and returns it as the first estimate
  revealEstimate?: Estimation;
};

export const totalFee = (estimates: Estimation[], revealEstimate?: Estimation): number =>
  [...estimates, ...(revealEstimate ? [revealEstimate] : [])]
    .map(estimate => estimate.fee)
    .reduce((acc, curr) => acc.plus(curr), BigNumber(0))
    .toNumber();

export const makeAccountOperations = (
  sender: Account,
  signer: ImplicitAccount | undefined,
  operations: Operation[]
): AccountOperations => {
  switch (sender.type) {
    case "ledger":
    case "mnemonic":
    case "secret_key":
      if (!signer) {
        throw new CustomError("Missing signer for implicit account operation");
      }
      if (sender.address.pkh !== signer.address.pkh) {
        throw new CustomError("Sender and Signer must be the same");
      }
      return {
        type: "implicit",
        operations,
        signer: sender,
        sender,
      };

    case "multisig":
      if (isNativeMultisigAccount(sender)) {
        return {
          type: "native_multisig",
          operations,
          sender,
        };
      }
      if (!signer) {
        throw new CustomError("Missing signer for multisig proposal");
      }
      return {
        type: "proposal",
        operations,
        sender,
        signer,
      };
  }
};
