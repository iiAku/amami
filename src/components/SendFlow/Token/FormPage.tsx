import { FormLabel } from "../../FormLabel";
import {
  type FA12TokenBalance,
  type FA2TokenBalance,
  type FA2Transfer,
  type TokenTransfer,
  formatTokenAmount,
  getRealAmount,
  isTokenAmountWithinBalance,
  tokenDecimals,
  tokenSymbolSafe,
} from "@amami/core";
import { type RawPkh, parseContractPkh, parsePkh } from "@amami/tezos";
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
  type FormPagePropsWithSender,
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

export const FormPage = (
  props: FormPagePropsWithSender<FormValues> & {
    token: FA12TokenBalance | FA2TokenBalance;
  }
) => {
  const { token } = props;
  const openSignPage = useOpenSignPageFormAction({
    SignPage,
    signPageExtraData: { token },
    FormPage,
    defaultFormPageProps: props,
    toOperation: toOperation(token),
  });

  const addToBatch = useAddToBatchFormAction(toOperation(token));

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

  const decimals = tokenDecimals(token);
  const prettyBalance = formatTokenAmount(token.balance, decimals);
  const smallestUnit = getSmallestUnit(Number(decimals));

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <FormPageHeader showNetwork={true} />
            <Dialog.Body>
              <Field.Root invalid={!!errors.prettyAmount}>
                <FormLabel size="sm">Amount</FormLabel>
                <InputGroup
                  endElement={<span data-testid="token-symbol">{tokenSymbolSafe(token)}</span>}
                >
                  <Input
                    disabled={isLoading}
                    step={smallestUnit}
                    type="number"
                    {...register("prettyAmount", {
                      required: "Amount is required",
                      validate: {
                        decimals: makeValidateDecimals(Number(decimals)),
                        max: value =>
                          isTokenAmountWithinBalance(token, value) ||
                          `Max amount is ${prettyBalance}`,
                      },
                    })}
                    placeholder={smallestUnit}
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
                  isDisabled={true}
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
                  label="To"
                  labelSize="sm"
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
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};

const toOperation =
  (token: FA12TokenBalance | FA2TokenBalance) =>
    (formValues: FormValues): TokenTransfer => {
      const fa2Operation: FA2Transfer = {
        type: "fa2",
        sender: parsePkh(formValues.sender),
        recipient: parsePkh(formValues.recipient),
        contract: parseContractPkh(token.contract),
        tokenId: token.tokenId,
        amount: getRealAmount(token, formValues.prettyAmount),
      };

      if (token.type === "fa2") {
        return fa2Operation;
      }

      return { ...fa2Operation, type: "fa1.2", tokenId: "0" };
    };
