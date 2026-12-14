import { FormLabel } from "../../FormLabel";
import { type Undelegation } from "@amami/core";
import { type RawPkh, parsePkh } from "@amami/tezos";
import { Dialog, Field } from "@amami/components";

import { FormProvider, useForm } from "react-hook-form";

import { SignPage } from "./SignPage";
import { OwnedAccountsAutocomplete } from "../../AddressAutocomplete";
import { AddressTile } from "../../AddressTile/AddressTile";
import { BakerIcon } from "../../../assets/icons";
import { FlowModalShell } from "../FlowModalShell";
import {
  useAddToBatchFormAction,
  useHandleOnSubmitFormActions,
  useOpenSignPageFormAction,
} from "../onSubmitFormActionHooks";
import { type FormPagePropsWithSender, FormSubmitButtons, formDefaultValues } from "../utils";

export type FormValues = {
  sender: RawPkh;
  baker: RawPkh;
};

export const FormPage = (props: FormPagePropsWithSender<FormValues>) => {
  const { sender } = props;
  // it must always be passed in from the parent component
  const baker = props.form?.baker;

  const openSignPage = useOpenSignPageFormAction({
    SignPage,
    signPageExtraData: undefined,
    FormPage,
    defaultFormPageProps: { sender },
    toOperation,
  });

  const addToBatch = useAddToBatchFormAction(toOperation);

  const {
    onFormSubmitActionHandlers: [onSingleSubmit, onBatchSubmit],
    isLoading,
  } = useHandleOnSubmitFormActions([openSignPage, addToBatch]);

  const form = useForm<FormValues>({
    mode: "onTouched",
    defaultValues: formDefaultValues({ sender }),
  });

  const { handleSubmit } = form;

  return (
    <FormProvider {...form}>
      <FlowModalShell
        footer={
          <Dialog.Footer>
            <FormSubmitButtons
              isLoading={isLoading}
              isValid
              onAddToBatch={handleSubmit(onBatchSubmit)}
              onSingleSubmit={handleSubmit(onSingleSubmit)}
            />
          </Dialog.Footer>
        }
        formProps={{ "data-testid": "undelegate-form" }}
        icon={<BakerIcon className="block-6 inline-6" />}
        subTitle="Select preview to end delegation or insert this transaction into a Batch."
        title="End Delegation"
      >
        <Field.Root>
          <OwnedAccountsAutocomplete
            allowUnknown={false}
            inputName="sender"
            isDisabled
            label="From"
            labelSize="sm"
          />
        </Field.Root>
        <FormLabel className="mbs-4" size="sm">
          Baker
        </FormLabel>
        {baker && <AddressTile address={parsePkh(baker)} />}
      </FlowModalShell>
    </FormProvider>
  );
};

const toOperation = (formValues: FormValues): Undelegation => ({
  type: "undelegation",
  sender: parsePkh(formValues.sender),
});
