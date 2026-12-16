import { Button, Dialog, useDynamicModalContext } from "@amami/components";
import { type Contact } from "@amami/core";
import { contactsActions, useAppDispatch } from "@amami/state";

import { type FC } from "react";

import { WarningIcon } from "../assets/icons";
import { CopyableAddress } from "./CopyableText";
import { ModalHeader } from "./ModalHeader";

/**
 * Modal used for deleting existing contact.
 *
 * @param contact - contact that will be deleted.
 */

export const DeleteContactModal: FC<{
  contact: Contact;
}> = ({ contact }) => {
  const dispatch = useAppDispatch();
  const { onClose } = useDynamicModalContext();
  const onDeleteContact = () => {
    dispatch(contactsActions.remove(contact.pkh));
    onClose();
  };
  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.CloseTrigger aria-label="Close" />
        <ModalHeader
          className="mbe-6"
          icon={<WarningIcon />}
          iconTone="warning"
          subtitle="Are you sure you want to delete this contact?"
          title="Delete Contact"
        />
        <Dialog.Body>
          <div className="flex flex-col items-center gap-3">
            <h2 className="text-base font-semibold">{contact.name}</h2>
            <CopyableAddress pkh={contact.pkh} />
          </div>
        </Dialog.Body>

        <Dialog.Footer className="flex gap-3">
          <Button className="flex-1" onClick={onClose} size="lg" variant="secondary">
            Cancel
          </Button>
          <Button className="flex-1" onClick={onDeleteContact} size="lg" variant="warning">
            Delete Contact
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
