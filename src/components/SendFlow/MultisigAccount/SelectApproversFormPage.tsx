import { FormLabel } from "../../FormLabel";
import {
  type ImplicitAccount,
  type MultisigKind,
  type NativeMultisigParticipant,
} from "@amami/core";
import { contract, makeStorageJSON } from "@amami/multisig";
import {
  aggregateBlsPublicKeys,
  isValidImplicitPkh,
  isValidTz4Pkh,
  parsePkh,
} from "@amami/tezos";
import {
  Button,
  Dialog,
  Field,
  IconButton,
  Input,
  useDynamicModalActions,
} from "@amami/components";
import { getPkhfromPk } from "@taquito/utils";
import {
  useAsyncActionHandler,
  useGetImplicitAccountSafe,
  useImplicitAccounts,
  useSelectedNetwork,
} from "@amami/state";

import { useMemo } from "react";
import { type FieldErrors, FormProvider, useFieldArray, useForm, useWatch } from "react-hook-form";

import { type FormValues } from "./FormValues";
import { getDuplicateSignerIndices } from "./getDuplicateSignerIndices";
import { MultisigThreshold } from "./MultisigThreshold";
import { NativeMultisigReviewFormPage } from "./NativeMultisigReviewFormPage";
import { SignTransactionFormPage } from "./SignTransactionFormPage";
import { KeyIcon, TrashIcon } from "../../../assets/icons";
import { Tz4LearnMoreLink } from "../../Tz4LearnMoreLink";
import { OwnedImplicitAccountsAutocomplete } from "../../AddressAutocomplete";
import { FormErrorMessage } from "../../FormErrorMessage";
import { ModalBackButton } from "../../ModalBackButton";
import { FlowPageHeading, HeaderWrapper } from "../FormPageHeader";
import {
  useHandleOnSubmitFormActions,
  useOpenSignPageFormAction,
} from "../onSubmitFormActionHooks";
import { type FormPageProps, formDefaultValues } from "../utils";

const getSignerFieldError = (
  errors: FieldErrors<FormValues>,
  index: number,
  field: "publicKey" | "proof"
): string | undefined => {
  const signerErrors = errors.signers?.[index] as
    | Partial<Record<"publicKey" | "proof", { message?: string }>>
    | undefined;
  return signerErrors?.[field]?.message;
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

export const SelectApproversFormPage = (
  props: FormPageProps<FormValues> & {
    sender?: ImplicitAccount;
    goBack: () => void;
    kind?: MultisigKind;
  }
) => {
  const { goBack, sender, kind = "contract", ...formValues } = props;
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

  const {
    formState: { errors, isValid },
    control,
    register,
    handleSubmit,
  } = form;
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
    FormPage: SelectApproversFormPage,
    defaultFormPageProps: props,
    toOperation,
  });
  const {
    onFormSubmitActionHandlers: [onSingleSubmit],
    isLoading: contractIsLoading,
  } = useHandleOnSubmitFormActions([openSignPage]);

  const { handleAsyncAction, isLoading: nativeIsLoading } = useAsyncActionHandler();
  const getImplicitAccount = useGetImplicitAccountSafe();
  const network = useSelectedNetwork();
  const implicitAccounts = useImplicitAccounts();
  const { openWith } = useDynamicModalActions();
  const ownedTz4Pkhs = useMemo(
    () =>
      new Set(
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
      const participants: NativeMultisigParticipant[] = [];
      const fieldErrors: {
        field: "publicKey" | "proof";
        index: number;
        message: string;
      }[] = [];

      values.signers.forEach((signer, index) => {
        const ownedAccount = getImplicitAccount(signer.val);
        const ownedProof =
          ownedAccount?.type === "secret_key" &&
          ownedAccount.curve === "bls" &&
          ownedAccount.proof
            ? { publicKey: ownedAccount.pk, proof: ownedAccount.proof }
            : undefined;
        const publicKey = ownedProof?.publicKey ?? signer.publicKey?.trim();
        const proof = ownedProof?.proof ?? signer.proof?.trim();

        let publicKeyMatches = false;
        if (!publicKey) {
          fieldErrors.push({
            index,
            field: "publicKey",
            message: "Public key is required for external participants",
          });
        } else {
          try {
            publicKeyMatches = getPkhfromPk(publicKey) === signer.val;
          } catch {
            publicKeyMatches = false;
          }
          if (!publicKeyMatches) {
            fieldErrors.push({
              index,
              field: "publicKey",
              message: "Public key does not match the participant address",
            });
          }
        }

        if (!proof) {
          fieldErrors.push({
            index,
            field: "proof",
            message: "Proof of possession is required for external participants",
          });
        }

        if (publicKey && proof && publicKeyMatches) {
          participants.push({
            type: "implicit",
            pkh: signer.val,
            publicKey,
            proof,
          });
        }
      });

      if (fieldErrors.length > 0) {
        fieldErrors.forEach(({ index, field, message }) => {
          form.setError(`signers.${index}.${field}`, { message });
        });
        return;
      }

      const aggregated = await aggregateBlsPublicKeys(participants, network);

      await openWith(
        <NativeMultisigReviewFormPage
          aggregated={aggregated}
          goBack={() =>
            openWith(
              <SelectApproversFormPage
                {...props}
                form={values}
                goBack={goBack}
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

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
          <form className="flex flex-1 flex-col min-block-0" onSubmit={handleSubmit(onSubmit)}>
            <HeaderWrapper compact>
              <ModalBackButton onClick={goBack} />
              <FlowPageHeading
                icon={<KeyIcon />}
                subTitle={
                  isNative
                    ? "Select the tz4 participants. All of them must sign every operation."
                    : "Select the participants of the contract and choose the minimum number of approvals."
                }
                title="Select Approvers"
              />
              <Dialog.CloseTrigger aria-label="Close" />
            </HeaderWrapper>

            <Dialog.Body className="
              flex-1 overflow-x-hidden overflow-y-auto pe-2 min-block-0
            ">
              <div className="mbe-4 flex justify-end">
                <Tz4LearnMoreLink />
              </div>
              {signersArray.fields.map((field, index) => {
                const fieldError = errors.signers?.[index]?.val?.message;
                const duplicateError = duplicateSignerIndices.has(index)
                  ? "Duplicate approver"
                  : undefined;
                const errorMessage = duplicateError ?? fieldError;
                const number = index + 1;
                const lastTwo = number % 100;
                const lastDigit = number % 10;
                const suffix =
                  lastTwo >= 11 && lastTwo <= 13
                    ? "th"
                    : lastDigit === 1
                      ? "st"
                      : lastDigit === 2
                        ? "nd"
                        : lastDigit === 3
                          ? "rd"
                          : "th";
                const ordinal = `${number}${suffix}`;
                const label = `${index === 0 ? "Select " : ""}${ordinal} approver`;
                const inputSize = signersCount > 1 ? "short" : "default";
                const signerValue = signPageExtraData.signers[index]?.val;
                const showNativeFields =
                  isNative &&
                  !!signerValue &&
                  isValidTz4Pkh(signerValue) &&
                  !ownedTz4Pkhs.has(signerValue);
                const publicKeyError = getSignerFieldError(errors, index, "publicKey");
                const proofError = getSignerFieldError(errors, index, "proof");
                const minSigners = isNative ? 2 : 1;
                return (
                  <Field.Root
                    className="mbe-4"
                    data-testid={`signer-input-${index}`}
                    invalid={!!errorMessage}
                    key={field.id}
                  >
                    <div className="flex items-end gap-3">
                      <div className="flex-1 min-inline-0">
                        <OwnedImplicitAccountsAutocomplete
                          allowUnknown
                          inputName={`signers.${index}.val` as const}
                          label={label}
                          labelSize="sm"
                          size={inputSize}
                          suggestionsPlacement="auto"
                          style={{ width: "100%" }}
                          validate={signer => {
                            if (isNative) {
                              return isValidTz4Pkh(signer)
                                ? undefined
                                : "Signer must be a valid TZ4 address";
                            }
                            return isValidImplicitPkh(signer)
                              ? undefined
                              : "Signer must be valid TZ address";
                          }}
                        />
                      </div>
                      {signersCount > minSigners && (
                        <IconButton
                          aria-label="Remove"
                          className="mbs-6 shrink-0 block-12 inline-6"
                          data-testid={`remove-signer-${index}`}
                          onClick={() => signersArray.remove(index)}
                          variant="unstyled"
                        >
                          <TrashIcon className="
                            stroke-gray-300 block-6 inline-6
                          " />
                        </IconButton>
                      )}
                    </div>
                    {errorMessage && (
                      <FormErrorMessage data-testid={`signer-${index}-error`}>
                        {errorMessage}
                      </FormErrorMessage>
                    )}
                    {showNativeFields && (
                      <div className="mbs-2 flex flex-col gap-2">
                        <p className="text-xs text-gray-400">
                          Participant package for external signer
                        </p>
                        <div className="flex gap-2">
                          <Input
                            aria-label="Public key"
                            data-testid={`signer-public-key-${index}`}
                            placeholder="BLpk..."
                            size="sm"
                            {...register(`signers.${index}.publicKey`, {
                              onChange: () => form.clearErrors(`signers.${index}.publicKey`),
                            })}
                          />
                          <Input
                            aria-label="Proof of possession"
                            data-testid={`signer-proof-${index}`}
                            placeholder="BLsig..."
                            size="sm"
                            {...register(`signers.${index}.proof`, {
                              onChange: () => form.clearErrors(`signers.${index}.proof`),
                            })}
                          />
                        </div>
                        {publicKeyError && (
                          <FormErrorMessage data-testid={`signer-${index}-public-key-error`}>
                            {publicKeyError}
                          </FormErrorMessage>
                        )}
                        {proofError && (
                          <FormErrorMessage data-testid={`signer-${index}-proof-error`}>
                            {proofError}
                          </FormErrorMessage>
                        )}
                      </div>
                    )}
                  </Field.Root>
                );
              })}
              <Button
                className="block ps-0"
                onClick={() => signersArray.append({ val: "" })}
                variant="specialCTA"
              >
                + Add Approver
              </Button>

              {isNative ? (
                <div className="mbs-6">
                  <MultisigThreshold
                    label="Signatures required:"
                    signersAmount={signersCount}
                    testId="native-threshold"
                    threshold={signersCount}
                  />
                </div>
              ) : (
                <Field.Root className="mbs-6" invalid={!!errors.threshold}>
                  <div className="flex items-center gap-2">
                    <FormLabel className="mbe-0! inline!" htmlFor="threshold-input" size="sm">
                      Min No. of approvals:
                    </FormLabel>
                    <Input
                      className="
                        field-sizing-content text-center inline-auto!
                        min-inline-12
                      "
                      data-testid="threshold-input"
                      id="threshold-input"
                      size="sm"
                      step={1}
                      type="number"
                      {...register("threshold", {
                        valueAsNumber: true,
                        required: "No. of approvals is required",
                        max: {
                          value: signersCount,
                          message: `Max no. of approvals is ${signersCount}`,
                        },
                        min: {
                          value: 1,
                          message: "Min no. of approvals is 1",
                        },
                      })}
                    />
                    <p className="text-xs text-gray-450" data-testid="max-signers">
                      out of {signersCount}
                    </p>
                  </div>
                  {errors.threshold && (
                    <FormErrorMessage data-testid="threshold-error">
                      {errors.threshold.message}
                    </FormErrorMessage>
                  )}
                </Field.Root>
              )}
            </Dialog.Body>
            <Dialog.Footer className="shrink-0">
              <Button
                className="inline-full"
                disabled={
                  !isValid ||
                  duplicateSignerIndices.size > 0 ||
                  (isNative && signersCount < 2)
                }
                loading={isLoading}
                size="lg"
                type="submit"
              >
                Review
              </Button>
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
