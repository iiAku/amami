import {
  prepareBlsAccount,
  useAsyncActionHandler,
  useIsPasswordSet,
  useRestoreFromMnemonic,
  useRestoreFromSecretKey,
  useValidateMasterPassword,
} from "@amami/state";
import { CustomError } from "@amami/utils";

import { useEffect, useRef } from "react";

import { useToast } from "../../../hooks/useToast";
import { type MasterPasswordStep, type OnboardingStep } from "../OnboardingStep";
import { EnterAndConfirmPassword } from "./password/EnterAndConfirmPassword";
import { EnterPassword } from "./password/EnterPassword";

export const MasterPassword = ({
  account,
  onClose,
  onVerify,
  goToStep,
}: {
  account?: MasterPasswordStep["account"];
  onClose?: () => void;
  onVerify?: (password: string) => void | Promise<void>;
  goToStep?: (step: OnboardingStep) => void;
}) => {
  const restoreFromMnemonic = useRestoreFromMnemonic();
  const restoreFromSecretKey = useRestoreFromSecretKey();
  const checkPassword = useValidateMasterPassword();
  const passwordHasBeenSet = useIsPasswordSet();
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();

  const handleSubmit = (password: string) =>
    handleAsyncAction(async () => {
      await checkPassword?.(password);

      if (onVerify) {
        return onVerify(password);
      }

      if (!account) {
        throw new CustomError("No account data provided.");
      }

      if (account.type === "generated_tz4") {
        if (!goToStep) {
          throw new CustomError("Cannot continue without onboarding navigation.");
        }
        const prepared = await prepareBlsAccount({
          label: account.label,
          password,
        });
        if (!isMountedRef.current) {
          return;
        }
        goToStep({
          type: "showTz4Backup",
          secretKey: prepared.secretKey,
          account: prepared.account,
          encryptedSecretKey: prepared.encryptedSecretKey,
        });
        return;
      }

      switch (account.type) {
        case "secret_key":
          await restoreFromSecretKey(account.secretKey, password, account.label);
          break;
        case "mnemonic":
          await restoreFromMnemonic({
            ...account,
            password,
            curve: "ed25519", // TODO: add support for other curves
          });
      }
      toast({ description: "Account successfully created!", status: "success" });
      onClose?.();
    });

  if (passwordHasBeenSet) {
    return <EnterPassword isLoading={isLoading} onSubmit={handleSubmit} />;
  }
  return <EnterAndConfirmPassword isLoading={isLoading} onSubmit={handleSubmit} />;
};
