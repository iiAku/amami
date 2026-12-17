import { type ImplicitAccount } from "@amami/core";
import { contract, makeStorageJSON } from "@amami/multisig";
import { parsePkh } from "@amami/tezos";

import { type FunctionComponent, useMemo } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";

import { type FormValues } from "./FormValues";
import { getDuplicateSignerIndices } from "./getDuplicateSignerIndices";
import { SignTransactionFormPage } from "./SignTransactionFormPage";
import {
  useHandleOnSubmitFormActions,
  useOpenSignPageFormAction,
} from "../onSubmitFormActionHooks";
import { type FormPageProps, formDefaultValues } from "../utils";

export type SelectApproversFormPageProps = FormPageProps<FormValues> & {
  sender?: ImplicitAccount;
  goBack: () => void;
};

const toOperation = (formValues: FormValues) => ({
  type: "contract_origination" as const,
  sender: parsePkh(formValues.sender),
  code: contract,
  storage: makeStorageJSON(
    formValues.sender,
    formValues.signers.map(signer => signer.val),
    String(formValues.threshold)
  ),
});

export const useSelectApproversForm = (
  props: SelectApproversFormPageProps,
  FormPage: FunctionComponent<SelectApproversFormPageProps>
) => {
  const { sender, ...formValues } = props;
  const form = useForm<FormValues>({
    mode: "onTouched",
    defaultValues: {
      sender: sender?.address.pkh ?? "",
      signers: [{ val: "" }],
      threshold: 1,
      ...formDefaultValues(formValues),
    },
  });
  const { control, handleSubmit } = form;
  const signersArray = useFieldArray({
    control,
    name: "signers",
    rules: { minLength: 1 },
  });
  const signPageExtraData = useWatch({ control }) as FormValues;
  const duplicateSignerIndices = useMemo(
    () => getDuplicateSignerIndices(signPageExtraData.signers),
    [signPageExtraData.signers]
  );
  const signersCount = signersArray.fields.length;

  const openSignPage = useOpenSignPageFormAction({
    SignPage: SignTransactionFormPage,
    signPageExtraData,
    FormPage,
    defaultFormPageProps: props,
    toOperation,
  });
  const {
    onFormSubmitActionHandlers: [onSingleSubmit],
    isLoading,
  } = useHandleOnSubmitFormActions([openSignPage]);

  const onSubmit = (values: FormValues) => {
    if (getDuplicateSignerIndices(values.signers).size > 0) {
      return;
    }
    return onSingleSubmit(values);
  };

  return {
    form,
    signersArray,
    duplicateSignerIndices,
    signersCount,
    isLoading,
    onSubmit: handleSubmit(onSubmit),
    addSigner: () => signersArray.append({ val: "" }),
    removeSigner: (index: number) => signersArray.remove(index),
  };
};
