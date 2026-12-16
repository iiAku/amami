import { type MultisigKind } from "@amami/core";
import { FormLabel } from "../../FormLabel";
import {
  Button,
  Dialog,
  Field,
  Input,
  InputGroup,
  useDynamicModalActions,
} from "@amami/components";
import {
  useGetMostFundedImplicitAccount,
  useImplicitAccounts,
  useValidateName,
} from "@amami/state";

import { FormProvider, useForm } from "react-hook-form";

import { SelectApproversFormPage } from "./SelectApproversFormPage";
import { EditAccountIcon } from "../../../assets/icons";
import { FormErrorMessage } from "../../FormErrorMessage";
import { FlowPageHeading, HeaderWrapper } from "../FormPageHeader";

type FormValues = {
  name: string;
};

export const NameMultisigFormPage = ({
  name,
  kind = "contract",
}: {
  name?: string;
  kind?: MultisigKind;
}) => {
  const form = useForm<FormValues>({
    mode: "onTouched",
    defaultValues: { name: name || "" },
  });
  const {
    formState: { errors, isValid },
    register,
    handleSubmit,
  } = form;

  const implicitAccounts = useImplicitAccounts();
  const getMostFundedImplicitAccount = useGetMostFundedImplicitAccount();

  const { openWith } = useDynamicModalActions();
  const openSelectApproversFormPage = ({ name }: FormValues) =>
    openWith(
      <SelectApproversFormPage
        form={{ name: name.trim() } as any}
        goBack={() => openWith(<NameMultisigFormPage name={name} kind={kind} />)}
        sender={getMostFundedImplicitAccount(implicitAccounts)}
        {...(kind === "native" ? { kind } : {})}
      />
    );

  const validateName = useValidateName();

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form onSubmit={handleSubmit(openSelectApproversFormPage)}>
            <HeaderWrapper compact>
              <FlowPageHeading
                icon={<EditAccountIcon />}
                subTitle="Name your account. The account name will only appear in your local Amami app."
                title="Account Name"
              />
              <Dialog.CloseTrigger aria-label="Close" />
            </HeaderWrapper>

            <Dialog.Body>
              <Field.Root invalid={!!errors.name}>
                <FormLabel size="sm">Account Name</FormLabel>
                <InputGroup>
                  <Input
                    data-testid="multisig-account-name"
                    type="text"
                    {...register("name", {
                      validate: validateName,
                    })}
                    placeholder="Account Name"
                  />
                </InputGroup>
                {errors.name && (
                  <FormErrorMessage data-testid="name-error">
                    {errors.name.message}
                  </FormErrorMessage>
                )}
              </Field.Root>
            </Dialog.Body>

            <Dialog.Footer>
              <Button className="inline-full" disabled={!isValid} size="lg" type="submit">
                Continue
              </Button>
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
