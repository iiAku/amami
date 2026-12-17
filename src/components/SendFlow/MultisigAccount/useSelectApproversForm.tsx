import {
  type ImplicitAccount,
  type MultisigKind,
} from "@amami/core";
import { contract, makeStorageJSON } from "@amami/multisig";
import {
  type RawPkh,
  aggregateBlsPublicKeys,
  parsePkh,
} from "@amami/tezos";
import { useDynamicModalActions } from "@amami/components";
import {
  useAsyncActionHandler,
  useGetImplicitAccountSafe,
  useImplicitAccounts,
  useMultisigAccounts,
  useSelectedNetwork,
} from "@amami/state";
import { CustomError } from "@amami/utils";

import { type FunctionComponent, useMemo } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";

import { type FormValues } from "./FormValues";
import { getDuplicateSignerIndices } from "./getDuplicateSignerIndices";
import {
  NATIVE_MULTISIG_ALREADY_EXISTS,
  NativeMultisigReviewFormPage,
} from "./NativeMultisigReviewFormPage";
import { getNativeMultisigParticipants } from "./nativeMultisigParticipants";
import { SignTransactionFormPage } from "./SignTransactionFormPage";
import {
  useHandleOnSubmitFormActions,
  useOpenSignPageFormAction,
} from "../onSubmitFormActionHooks";
import { type FormPageProps, formDefaultValues } from "../utils";

export type SelectApproversFormPageProps = FormPageProps<FormValues> & {
  sender?: ImplicitAccount;
  goBack: () => void;
  kind?: MultisigKind;
};

const toOperation = (formValues: FormValues) => ({
  type: "contract_origination" as const,
  sender: parsePkh(formValues.sender),
  code: contract,
  storage: makeStorageJSON(
    formValues.sender,
    formValues.signers.map(s => s.val),
    String(formValues.threshold)
  ),
});

export const useSelectApproversForm = (
  props: SelectApproversFormPageProps,
  FormPage: FunctionComponent<SelectApproversFormPageProps>
) => {
  const { kind = "contract", sender, ...formValues } = props;
  const isNative = kind === "native";
  const form = useForm<FormValues>({
    mode: "onTouched",
    defaultValues: {
      sender: sender?.address.pkh ?? "",
      signers: isNative ? [{ val: "" }, { val: "" }] : [{ val: "" }],
      threshold: isNative ? 2 : 1,
      ...formDefaultValues(formValues),
    },
  });
  const { control, handleSubmit } = form;
  const signersArray = useFieldArray({
    control,
    name: "signers",
    rules: { minLength: isNative ? 2 : 1 },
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
    isLoading: contractIsLoading,
  } = useHandleOnSubmitFormActions([openSignPage]);
  const { handleAsyncAction, isLoading: nativeIsLoading } = useAsyncActionHandler();
  const getImplicitAccount = useGetImplicitAccountSafe();
  const multisigAccounts = useMultisigAccounts();
  const network = useSelectedNetwork();
  const implicitAccounts = useImplicitAccounts();
  const { openWith } = useDynamicModalActions();
  const ownedTz4Pkhs = useMemo(
    () =>
      new Set<RawPkh>(
        implicitAccounts
          .filter(
            account =>
              account.type === "secret_key" && account.curve === "bls" && !!account.proof
          )
          .map(account => account.address.pkh)
      ),
    [implicitAccounts]
  );
  const isLoading = contractIsLoading || nativeIsLoading;

  const onSubmit = (values: FormValues) => {
    if (getDuplicateSignerIndices(values.signers).size > 0) {
      return;
    }

    if (!isNative) {
      return onSingleSubmit(values);
    }

    return handleAsyncAction(async () => {
      const { participants, errors: fieldErrors } = getNativeMultisigParticipants(
        values.signers,
        getImplicitAccount
      );

      if (fieldErrors.length > 0) {
        fieldErrors.forEach(({ index, field, message }) => {
          form.setError(`signers.${index}.${field}`, { message });
        });
        return;
      }

      const aggregated = await aggregateBlsPublicKeys(participants, network);
      if (
        multisigAccounts.some(
          multisig => multisig.address.pkh === aggregated.address.pkh
        )
      ) {
        throw new CustomError(NATIVE_MULTISIG_ALREADY_EXISTS);
      }

      await openWith(
        <NativeMultisigReviewFormPage
          aggregated={aggregated}
          goBack={() =>
            openWith(
              <FormPage
                {...props}
                form={values}
                goBack={props.goBack}
                kind={kind}
                sender={sender}
              />
            )
          }
          name={values.name.trim()}
          signers={participants}
        />,
        { size: "sm" }
      );
    });
  };

  return {
    form,
    isNative,
    signersArray,
    signPageExtraData,
    duplicateSignerIndices,
    signersCount,
    ownedTz4Pkhs,
    isLoading,
    onSubmit: handleSubmit(onSubmit),
    addSigner: () => signersArray.append({ val: "" }),
    removeSigner: (index: number) => signersArray.remove(index),
  };
};
