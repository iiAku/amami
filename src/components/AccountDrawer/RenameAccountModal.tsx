import { FormLabel } from "../FormLabel";
import { Button, Dialog, Field, Input, useDynamicModalContext } from "@amami/components";
import { type Account } from "@amami/core";
import { renameAccount, useAppDispatch, useValidateName } from "@amami/state";

import { type FC } from "react";
import { useForm } from "react-hook-form";

import { EditAccountIcon } from "../../assets/icons";
import { ModalHeader } from "../ModalHeader";

export const RenameAccountModal: FC<{
  account: Account;
}> = ({ account }) => {
  const dispatch = useAppDispatch();
  const { onClose } = useDynamicModalContext();

  const onSubmitNewName = ({ name }: { name: string }) => {
    dispatch(renameAccount(account, name));
    onClose();
  };

  const {
    handleSubmit,
    formState: { isValid, errors },
    register,
    reset,
  } = useForm<{ name: string }>({
    mode: "onTouched",
    defaultValues: { name: account.label },
  });
  const onSubmit = ({ name }: { name: string }) => {
    onSubmitNewName({ name: name.trim() });
    reset();
  };

  const validateName = useValidateName(account.label);

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <form onSubmit={handleSubmit(onSubmit)}>
          <Dialog.CloseTrigger aria-label="Close" />
          <ModalHeader
            className="mbe-6"
            icon={<EditAccountIcon className="block-6 inline-6" />}
            subtitle="Edit your account name here."
            title="Edit Name"
          />
          <Dialog.Body>
            <Field.Root invalid={!!errors.name}>
              <FormLabel>Account name</FormLabel>
              <Input
                type="text"
                {...register("name", {
                  required: "Name is required",
                  validate: validateName,
                })}
                placeholder="Enter contact's name"
              />
              {errors.name && (
                <Field.ErrorText data-testid="name-error">{errors.name.message}</Field.ErrorText>
              )}
            </Field.Root>
          </Dialog.Body>

          <Dialog.Footer>
            <Button className="mbe-2 inline-full" disabled={!isValid} size="lg" type="submit">
              Save
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
