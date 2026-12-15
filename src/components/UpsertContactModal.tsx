import { FormLabel } from "./FormLabel";
import { Button, Dialog, Field, Input, useDynamicModalContext } from "@amami/components";
import { type Contact } from "@amami/core";
import {
  contactsActions,
  useAppDispatch,
  useValidateName,
  useValidateNewContactPkh,
} from "@amami/state";

import { type FC } from "react";
import { useForm } from "react-hook-form";

import { FormErrorMessage } from "./FormErrorMessage";

/**
 * Modal used for both adding new contacts & editing existing contacts.
 *
 * Contact is checked for having unique name & pkh (among all accounts & other contacts) before being added.
 *
 * @param contact - optional / partial data for creating new contact, or full data for editing existing contact.
 */
export const UpsertContactModal: FC<{
  contact?: Contact;
}> = ({ contact }) => {
  const dispatch = useAppDispatch();
  const { onClose } = useDynamicModalContext();

  // When editing existing contact, its name & pkh are known and provided to the modal.
  const isEdit = !!(contact?.pkh && contact.name);

  const onSubmitContact = (newContact: Contact) => {
    dispatch(contactsActions.upsert(newContact));
    onClose();
    reset();
  };

  const {
    handleSubmit,
    formState: { isValid, errors },
    register,
    reset,
  } = useForm<Contact>({
    mode: "onTouched",
    defaultValues: contact,
  });

  const onSubmit = ({ name, pkh }: Contact) => {
    onSubmitContact({ name: name.trim(), pkh });
  };

  const validatePkh = useValidateNewContactPkh();
  const validateName = useValidateName(contact?.name);

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <form onSubmit={handleSubmit(onSubmit)}>
          <Dialog.Header className="text-center">
            {isEdit ? "Edit Contact" : "Add Contact"}
          </Dialog.Header>
          <Dialog.CloseTrigger aria-label="Close" />
          <Dialog.Body>
            <Field.Root className="my-5" invalid={!!errors.name}>
              <FormLabel>Name</FormLabel>
              <Input
                type="text"
                {...register("name", {
                  required: "Name is required",
                  validate: validateName,
                })}
                placeholder="Enter contact's name"
              />
              {errors.name && (
                <FormErrorMessage data-testid="name-error">{errors.name.message}</FormErrorMessage>
              )}
            </Field.Root>
            <Field.Root className="my-5" invalid={!!errors.pkh}>
              <FormLabel>Address</FormLabel>
              <Input
                type="text"
                {...register("pkh", {
                  required: "Address is required",
                  validate: isEdit ? () => true : validatePkh,
                })}
                disabled={isEdit}
                placeholder="Enter contact's tz address"
                variant={isEdit ? "filled" : undefined}
              />
              {errors.pkh && (
                <FormErrorMessage data-testid="address-error">
                  {errors.pkh.message}
                </FormErrorMessage>
              )}
            </Field.Root>
          </Dialog.Body>

          <Dialog.Footer className="pbs-4!">
            <div className="inline-full">
              <Button
                className="mbe-2 inline-full"
                data-testid="confirmation-button"
                disabled={!isValid}
                size="lg"
                type="submit"
              >
                {isEdit ? "Update" : "Add to Address Book"}
              </Button>
            </div>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
