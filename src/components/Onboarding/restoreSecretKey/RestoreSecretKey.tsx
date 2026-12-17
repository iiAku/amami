import { FormLabel } from "../../FormLabel";
import {
  isBlsSecretKey,
  isEncryptedSecretKeyPrefix,
  useAsyncActionHandler,
} from "@amami/state";
import { decryptSecretKey } from "@amami/tezos";
import { Button, Field, Textarea } from "@amami/components";

import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { KeyIcon } from "../../../assets/icons";
import { Tz4LearnMoreLink } from "../../Tz4LearnMoreLink";
import { PasswordInput } from "../../PasswordInput";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep } from "../OnboardingStep";

export const RestoreSecretKey = ({ goToStep }: { goToStep: (step: OnboardingStep) => void }) => {
  const [isEncrypted, setIsEncrypted] = useState(false);
  const [isBls, setIsBls] = useState(false);
  const { handleAsyncAction } = useAsyncActionHandler();

  const form = useForm<{ secretKey: string; password: string }>({
    mode: "onTouched",
    defaultValues: { password: "" },
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const onSubmit = async ({
    secretKey: rawSecretKey,
    password,
  }: {
    secretKey: string;
    password: string;
  }) =>
    handleAsyncAction(async () => {
      const unencryptedSecretKey = await decryptSecretKey(rawSecretKey.trim(), password);
      goToStep({
        type: "nameAccount",
        account: { type: "secret_key", secretKey: unencryptedSecretKey },
      });
    });

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle="Paste the secret key of the account you want to import (including BLsk/BLesk for tz4). If it is encrypted, you will be asked for its password."
      title="Insert Secret Key"
    >
      <FormProvider {...form}>
        <form onSubmit={handleSubmit(onSubmit)} style={{ width: "100%" }}>
          <Field.Root invalid={!!errors.secretKey}>
            <FormLabel>Secret Key</FormLabel>
            <Textarea
              data-testid="secret-key"
              {...register("secretKey", {
                required: "Secret key is required",
                // taken from https://github.com/ecadlabs/taquito/blob/master/packages/taquito-signer/src/taquito-signer.ts#L95
                onChange: event => {
                  const value = event.target.value.trim();
                  setIsEncrypted(isEncryptedSecretKeyPrefix(value));
                  setIsBls(isBlsSecretKey(value));
                },
              })}

              className="min-block-32.5"
              placeholder="Your secret key"
            />
            {errors.secretKey && <Field.ErrorText>{errors.secretKey.message}</Field.ErrorText>}
          </Field.Root>

          {isBls && (
            <div
              className="
                mbs-4 rounded-md border border-gray-700 bg-gray-800/60 p-3
                text-sm text-gray-300
              "
              data-testid="tz4-import-notice"
            >
              <p>
                This is a tz4 (BLS) secret key. Amami can import and use it. To create a new tz4
                address instead, use Generate tz4 address in Add Account.
              </p>
              <Tz4LearnMoreLink className="mbs-2" />
            </div>
          )}

          {isEncrypted && (
            <Field.Root className="mbs-5" invalid={!!errors.password}>
              <PasswordInput
                data-testid="password"
                inputName="password"
                label="Secret Key Password"
                placeholder="Enter the secret key password"
                required="Secret key password is required"
              />
              {errors.password && <Field.ErrorText>{errors.password.message}</Field.ErrorText>}
            </Field.Root>
          )}

          <Button
            className="mbs-8 inline-full"
            data-testid="restore-continue-button"
            disabled={!isValid}
            size="lg"
            type="submit"
          >
            Continue
          </Button>
        </form>
      </FormProvider>
    </ModalContentWrapper>
  );
};
