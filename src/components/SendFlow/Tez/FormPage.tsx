import { FormLabel } from "../../FormLabel";
import { type TezTransfer } from "@amami/core";
import { type RawPkh, TEZ, TEZ_DECIMALS, parsePkh, tezToMutez } from "@amami/tezos";
import { Dialog, Field, Input, InputGroup } from "@amami/components";

import { FormProvider, useForm } from "react-hook-form";

import { SignPage } from "./SignPage";
import { ArrowDownIcon } from "../../../assets/icons";
import { KnownAccountsAutocomplete, OwnedAccountsAutocomplete } from "../../AddressAutocomplete";
import { FormErrorMessage } from "../../FormErrorMessage";
import { FormPageHeader } from "../FormPageHeader";
import {
  useAddToBatchFormAction,
  useHandleOnSubmitFormActions,
  useOpenSignPageFormAction,
} from "../onSubmitFormActionHooks";
import {
  type FormPageProps,
  FormSubmitButtons,
  formDefaultValues,
  getSmallestUnit,
  makeValidateDecimals,
} from "../utils";

export type FormValues = {
  sender: RawPkh;
  recipient: RawPkh;
  prettyAmount: string;
};

export const FormPage = ({
  showPreview = true,
  ...props
}: FormPageProps<FormValues> & { showPreview?: boolean }) => {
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
    register,
    handleSubmit,
  } = form;

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <FormPageHeader showNetwork={true} />
            <Dialog.Body>
              <Field.Root invalid={!!errors.prettyAmount}>
                <FormLabel size="sm">Amount</FormLabel>

                <InputGroup endElement={TEZ}>
                  <Input
                    disabled={isLoading}
                    step={getSmallestUnit(TEZ_DECIMALS)}
                    type="number"
                    {...register("prettyAmount", {
                      required: "Amount is required",
                      validate: makeValidateDecimals(TEZ_DECIMALS),
                    })}
                    placeholder="0.000000"
                  />
                </InputGroup>
                {errors.prettyAmount && (
                  <FormErrorMessage data-testid="amount-error">
                    {errors.prettyAmount.message}
                  </FormErrorMessage>
                )}
              </Field.Root>

              <Field.Root className="mbs-4" invalid={!!errors.sender}>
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
              <div aria-hidden="true" className="flex justify-center py-1">
                <ArrowDownIcon className="text-gray-450 block-4 inline-4" />
              </div>
              <Field.Root className="mbs-2" invalid={!!errors.recipient}>
                <KnownAccountsAutocomplete
                  allowUnknown
                  inputName="recipient"
                  labelSize="sm"
                  label="To"
                />
                {errors.recipient && (
                  <FormErrorMessage data-testid="recipient-error">
                    {errors.recipient.message}
                  </FormErrorMessage>
                )}
              </Field.Root>
            </Dialog.Body>
            <Dialog.Footer>
              <FormSubmitButtons
                isLoading={isLoading}
                isValid={isValid}
                onAddToBatch={handleSubmit(onBatchSubmit)}
                onSingleSubmit={handleSubmit(onSingleSubmit)}
                showPreview={showPreview}
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};

const toOperation = (formValues: FormValues): TezTransfer => ({
  type: "tez",
  amount: tezToMutez(formValues.prettyAmount).toFixed(),
  recipient: parsePkh(formValues.recipient),
});
