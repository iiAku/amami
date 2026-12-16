import { type Account, type ImplicitAccount, isNativeMultisigAccount } from "@amami/core";

import { MultisigPendingOperations } from "./MultisigPendingOperations";
import { NativeMultisigPendingOperations } from "./MultisigPendingOperations/NativeMultisigPendingOperations";
import { NativeMultisigRevealPrompt } from "./MultisigPendingOperations/NativeMultisigRevealPrompt";
import { PendingUnstakeRequests } from "./PendingUnstakeRequests";

export const PendingTab = ({
  account,
  hasPendingMultisigOperations,
  hasPendingUnstakeRequests,
}: {
  account: Account;
  hasPendingMultisigOperations: boolean;
  hasPendingUnstakeRequests: boolean;
}) => (
  <>
    {isNativeMultisigAccount(account) && (
      <>
        {!account.proof && <NativeMultisigRevealPrompt account={account} />}
        <NativeMultisigPendingOperations account={account} />
      </>
    )}
    {hasPendingMultisigOperations &&
      account.type === "multisig" &&
      !isNativeMultisigAccount(account) && (
        <MultisigPendingOperations account={account} />
      )}
    {hasPendingUnstakeRequests &&
      (account.type !== "multisig" || isNativeMultisigAccount(account)) && (
        <PendingUnstakeRequests account={account as ImplicitAccount} />
      )}
  </>
);
