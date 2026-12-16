import { type Account } from "@amami/core";
import { Dialog } from "@amami/components";

import { SlashIcon } from "../../../assets/icons";
import { ModalHeader } from "../../ModalHeader";
import { AccountInfoContent } from "./AccountInfoContent";

export const AccountInfoModal = ({ account }: { account: Account }) => (
  <Dialog.Positioner>
    <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
      <Dialog.CloseTrigger aria-label="Close" />
      <ModalHeader
        icon={<SlashIcon />}
        subtitle="Public information for this account"
        title="Public Info"
      />
      <Dialog.Body className="mbs-6 overflow-y-auto min-block-0">
        <AccountInfoContent account={account} />
      </Dialog.Body>
    </Dialog.Content>
  </Dialog.Positioner>
);
