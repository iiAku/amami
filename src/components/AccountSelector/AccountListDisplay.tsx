import { type Account } from "@amami/core";
import { Menu } from "@amami/components";

import { AccountListRow } from "./AccountListRow";

export const AccountListDisplay = ({
  accounts,
  onSelect,
}: {
  accounts: Account[];
  onSelect: (account: Account) => void;
}) => (
  <Menu.Positioner>
    <Menu.Content className="
      z-50 overflow-y-auto p-1 max-block-75 min-inline-40
    ">
      {accounts.map(account => (
        <Menu.Item
          className="
            rounded-md px-2 py-1 inline-full
            hover:bg-gray-700/60
            focus-visible:outline-2 focus-visible:outline-green
          "

          key={account.address.pkh}
          aria-label={account.label}
          onClick={() => {
            onSelect(account);
          }}
          value={account.address.pkh}
        >
          <AccountListRow address={account.address} />
        </Menu.Item>
      ))}
    </Menu.Content>
  </Menu.Positioner>
);
