import { type Account } from "@amami/core";

import { type ReactNode } from "react";

import { AccountTileIcon } from "./AccountTile/AccountTileIcon";

/** Account avatar, name and address, shared by the account headers. */
export const AccountIdentity = ({
  account,
  children,
}: {
  account: Account;
  children?: ReactNode;
}) => (
  <>
    <AccountTileIcon account={account} size="lg" />
    <div className="flex flex-1 justify-between gap-3 ms-3 min-inline-0">
      <div className="min-inline-0" data-testid="account-identifier">
        <h2 className="truncate text-sm font-semibold">{account.label}</h2>
        <p className="font-mono text-xs break-all text-gray-450">{account.address.pkh}</p>
      </div>
      {children}
    </div>
  </>
);
