import { type Account } from "@amami/core";

import { AccountBalance } from "../AccountBalance";
import { AccountIdentity } from "../AccountIdentity";
import { accountIconGradient } from "../AccountTile/AccountTile";

export const AccountTokenHeader = ({ account }: { account: Account }) => (
  <div
    className="flex items-center rounded-t-lg px-4 py-4"
    data-testid="header"
    style={{
      background: accountIconGradient({
        left: "-10px",
        top: "-10px",
        account,
        radius: "100px",
        mainBackgroundColor: "var(--color-gray-800)",
      }),
    }}
  >
    <AccountIdentity account={account}>
      <div className="flex flex-col-reverse">
        <AccountBalance className="align-bottom" address={account.address.pkh} />
      </div>
    </AccountIdentity>
  </div>
);
