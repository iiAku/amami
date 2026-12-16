import { type LedgerAccount, type MnemonicAccount } from "@amami/core";
import { Dialog } from "@amami/components";

import { SlashIcon } from "../../../assets/icons";
import { DetailRow } from "../../DetailRow";
import { ModalHeader } from "../../ModalHeader";

/**
 * Shows account's derivation information
 *
 * @param account -
 */
export const InfoModal = ({ account }: { account: LedgerAccount | MnemonicAccount }) => {
  const values = [
    {
      title: "Template",
      content: account.derivationPathTemplate,
    },
    {
      title: "Path",
      content: account.derivationPath,
    },
    {
      title: "Type (Curve)",
      content: account.curve,
    },
  ];

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.CloseTrigger aria-label="Close" />
        <ModalHeader
          icon={<SlashIcon />}
          subtitle="Path used to derive this account"
          title="Derivation Info"
        />
        <Dialog.Body className="mbs-6">
          {values.map(({ title, content }) => {
            if (!content) {
              return null;
            }
            return (
              <DetailRow
                className="last:border-transparent"
                key={content}
                label={title}
                value={<span className="font-mono break-all">{content}</span>}
              />
            );
          })}
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
