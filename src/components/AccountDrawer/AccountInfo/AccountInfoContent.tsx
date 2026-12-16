import { type Account, isNativeMultisigAccount } from "@amami/core";

import { ContractMultisigInfo } from "./ContractMultisigInfo";
import { ImplicitAccountInfo } from "./ImplicitAccountInfo";
import { NativeMultisigInfo } from "./NativeMultisigInfo";

export const AccountInfoContent = ({ account }: { account: Account }) => {
  if (account.type === "multisig") {
    return isNativeMultisigAccount(account) ? (
      <NativeMultisigInfo account={account} />
    ) : (
      <ContractMultisigInfo account={account} />
    );
  }

  return <ImplicitAccountInfo account={account} />;
};
