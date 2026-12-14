import { type Delegation } from "@amami/core";
import { type RawPkh, parseImplicitPkh, parsePkh } from "@amami/tezos";
import { Dialog, Field } from "@amami/components";

import { FormProvider, useForm } from "react-hook-form";

import { SignPage } from "./SignPage";
import { BakersAutocomplete, OwnedAccountsAutocomplete } from "../../AddressAutocomplete";
import { FormErrorMessage } from "../../FormErrorMessage";
import { BakerIcon } from "../../../assets/icons";
import { FlowModalShell } from "../FlowModalShell";
import {
  useAddToBatchFormAction,
  useHandleOnSubmitFormActions,
  useOpenSignPageFormAction,
} from "../onSubmitFormActionHooks";
import { type FormPageProps, FormSubmitButtons, formDefaultValues } from "../utils";

export type FormValues = {
  sender: RawPkh;
  baker: RawPkh;
};

export const FormPage = (props: FormPageProps<FormValues>) => {
  const baker = props.form?.baker;

  const openSignPage = useOpenSignPageFormAction({
    SignPage,
    signPageExtraData: undefined,
    FormPage,
    defaultFormPageProps: props,
    toOperation,
  });

  const addToBatch = useAddToBatchFormAction(toOperation);

  const {
    onFormSubmitActionHandlers: [onSingleSubmit, onBatchSubmit],
    isLoading,
  } = useHandleOnSubmitFormActions([openSignPage, addToBatch]);

  const form = useForm<FormValues>({
    mode: "onTouched",
    defaultValues: formDefaultValues(props),
  });

  const {
    formState: { isValid, errors },
    handleSubmit,
  } = form;

  return (
    <FormProvider {...form}>
      <FlowModalShell
        footer={
          <Dialog.Footer>
            <FormSubmitButtons
              isLoading={isLoading}
              isValid={isValid}
              onAddToBatch={handleSubmit(onBatchSubmit)}
              onSingleSubmit={handleSubmit(onSingleSubmit)}
            />
          </Dialog.Footer>
        }
        formProps={{ "data-testid": "delegate-form" }}
        icon={<BakerIcon className="block-6 inline-6" />}
        subTitle={
          baker
            ? "Choose the baker this account will delegate to."
            : "Delegate your tez to a Tezos baker to earn rewards."
        }
        title={baker ? "Change Baker" : "Delegate"}
      >
        <Field.Root invalid={!!errors.sender}>
          <OwnedAccountsAutocomplete
            allowUnknown={false}
            inputName="sender"
            isDisabled={!!props.sender}
            label="From"
            labelSize="sm"
          />
          {errors.sender && (
            <FormErrorMessage data-testid="from-error">
              {errors.sender.message}
            </FormErrorMessage>
          )}
        </Field.Root>

        <Field.Root className="mbs-4" data-testid="baker" invalid={!!errors.baker}>
          <BakersAutocomplete allowUnknown inputName="baker" label="Baker" labelSize="sm" />
          {errors.baker && <FormErrorMessage>{errors.baker.message}</FormErrorMessage>}
        </Field.Root>
      </FlowModalShell>
    </FormProvider>
  );
};

const toOperation = (formValues: FormValues): Delegation => ({
  type: "delegation",
  sender: parsePkh(formValues.sender),
  recipient: parseImplicitPkh(formValues.baker),
});
