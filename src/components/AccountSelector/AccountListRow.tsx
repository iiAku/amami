import { ACCOUNT_NAME_MAX_LENGTH } from "@amami/components";
import { type Address } from "@amami/tezos";

import { AddressTile } from "../AddressTile/AddressTile";
import { ACCOUNT_SELECTOR_BALANCE_DECIMALS } from "./constants";

export const AccountListRow = ({
  address,
  hideBalance,
}: {
  address: Address;
  hideBalance?: boolean;
}) => (
  <AddressTile
    balanceDecimals={ACCOUNT_SELECTOR_BALANCE_DECIMALS}
    expand
    labelMaxLength={ACCOUNT_NAME_MAX_LENGTH}
    className="
      cursor-pointer rounded-md bg-transparent! p-0!
      hover:bg-transparent!
    "
    address={address}
    hideBalance={hideBalance}
  />
);
