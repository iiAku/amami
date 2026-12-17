import { type Account, type ImplicitAccount, isNativeMultisigAccount } from "@amami/core";

import { MultisigPendingOperations } from "./MultisigPendingOperations";
import { NativeMultisigPendingOperations } from "./MultisigPendingOperations/NativeMultisigPendingOperations";
import { NativeMultisigSetupPrompt } from "./MultisigPendingOperations/NativeMultisigSetupPrompt";
import { PendingUnstakeRequests } from "./PendingUnstakeRequests";

export const PendingTab = ({
  account,
  hasPendingMultisigOperations,
  hasPendingUnstakeRequests,
  showSetupPrompt,
}: {
  account: Account;
  hasPendingMultisigOperations: boolean;
  hasPendingUnstakeRequests: boolean;
  showSetupPrompt: boolean;
}) => (
  <>
    {isNativeMultisigAccount(account) && (
      <>
        {showSetupPrompt && <NativeMultisigSetupPrompt account={account} />}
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
