import { FormLabel } from "../../FormLabel";
import { type Unstake } from "@amami/core";
import { type RawPkh, TEZ, TEZ_DECIMALS, parsePkh, tezToMutez } from "@amami/tezos";
import { Dialog, Field, Input, InputGroup } from "@amami/components";

import { BigNumber } from "bignumber.js";
import { FormProvider, useForm } from "react-hook-form";

import { SignPage } from "./SignPage";
import { TezTile } from "../../AssetTiles/TezTile";
import { CoinIcon } from "../../../assets/icons";
import { FormErrorMessage } from "../../FormErrorMessage";
import { FlowModalShell } from "../FlowModalShell";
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

type FormValues = {
  sender: RawPkh;
  prettyAmount: string;
};

// TODO: test
export const FormPage = (props: FormPageProps<FormValues> & { stakedBalance: number }) => {
  const stakedBalance = props.stakedBalance;

  const openSignPage = useOpenSignPageFormAction({
    SignPage,
    signPageExtraData: { stakedBalance },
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
        formProps={{}}
        icon={<CoinIcon className="block-6 inline-6" />}
        subTitle="Choose how much staked tez to unstake."
        title="Select amount"
      >
        <FormLabel size="sm">Stake amount</FormLabel>
        <TezTile mutezAmount={stakedBalance} />

        <Field.Root className="mbs-4" invalid={!!errors.prettyAmount}>
          <FormLabel size="sm">Enter Amount</FormLabel>
          <InputGroup endElement={TEZ}>
            <Input
              disabled={isLoading}
              placeholder="0.000000"
              step={getSmallestUnit(TEZ_DECIMALS)}
              type="number"
              {...register("prettyAmount", {
                required: "Amount is required",
                validate: value => {
                  if (tezToMutez(value).gt(BigNumber(stakedBalance))) {
                    return "Amount must be less than or equal to the staked balance";
                  }
                  return makeValidateDecimals(TEZ_DECIMALS)(value);
                },
              })}
            />
          </InputGroup>
          {errors.prettyAmount && (
            <FormErrorMessage data-testid="amount-error">
              {errors.prettyAmount.message}
            </FormErrorMessage>
          )}
        </Field.Root>
      </FlowModalShell>
    </FormProvider>
  );
};

const toOperation = (formValues: FormValues): Unstake => ({
  type: "unstake",
  amount: tezToMutez(formValues.prettyAmount).toFixed(),
  sender: parsePkh(formValues.sender),
});
