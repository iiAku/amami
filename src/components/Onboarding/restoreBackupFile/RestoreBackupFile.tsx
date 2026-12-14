import {
  type Backup,
  parseBackupFile,
  restoreBackupFile,
  useAsyncActionHandler,
  useImplicitAccounts,
} from "@amami/state";
import { Button, Dialog, Field } from "@amami/components";

import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { RotateIcon } from "../../../assets/icons";
import { persistor } from "../../../utils/persistor";
import { reloadApp } from "../../../utils/reloadApp";
import { FormLabel } from "../../FormLabel";
import { FileInput } from "../../FileInput";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { RestoreBackupConfirm } from "./RestoreBackupConfirm";
import { RestoreBackupSuccess } from "./RestoreBackupSuccess";

type FormFields = {
  file: FileList;
};

type RestoreStep = "form" | "confirm" | "success";

export const RestoreBackupFile = ({
  onRestoreComplete,
}: {
  onRestoreComplete?: () => void;
}) => {
  const form = useForm<FormFields>({
    mode: "onTouched",
  });
  const {
    handleSubmit,
    register,
    formState: { errors, isValid },
  } = form;
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const accountsExist = useImplicitAccounts().length > 0;
  const [step, setStep] = useState<RestoreStep>("form");
  const [preparedBackup, setPreparedBackup] = useState<Backup>();

  const applyBackup = async (backup: Backup) => {
    persistor.pause();

    try {
      await persistor.flush();
      restoreBackupFile(backup);
    } catch (error) {
      persistor.persist();
      throw error;
    }

    setStep("success");
    onRestoreComplete?.();
  };

  const onSubmit = ({ file }: FormFields) =>
    handleAsyncAction(async () => {
      const prepared = parseBackupFile(await file[0].text());

      if (accountsExist) {
        setPreparedBackup(prepared);
        setStep("confirm");
        return;
      }

      await applyBackup(prepared);
    });

  const onConfirm = () => {
    if (!preparedBackup) {
      return;
    }

    void handleAsyncAction(() => applyBackup(preparedBackup));
  };

  if (step === "success") {
    return <RestoreBackupSuccess onOpenWallet={reloadApp} />;
  }

  if (step === "confirm" && preparedBackup) {
    return (
      <RestoreBackupConfirm
        isLoading={isLoading}
        onCancel={() => {
          setPreparedBackup(undefined);
          setStep("form");
        }}
        onConfirm={onConfirm}
      />
    );
  }

  return (
    <ModalContentWrapper
      icon={<RotateIcon />}
      subtitle="Select a JSON backup file."
      title="Restore from Backup"
    >
      <FormProvider {...form}>
        <form onSubmit={handleSubmit(onSubmit)} style={{ width: "100%" }}>
          <Dialog.Body>
            <Field.Root invalid={!!errors.file}>
              <FormLabel>Upload File</FormLabel>
              <div className="flex">
                <FileInput
                  data-testid="file-input"
                  {...register("file", { required: "File is required" })}
                  accept=".json"
                  type="file"
                />
              </div>
              {errors.file && (
                <Field.ErrorText data-testid="file-errors">{errors.file.message}</Field.ErrorText>
              )}
            </Field.Root>
            <Button
              className="mbs-8 inline-full"
              disabled={!isValid || isLoading}
              loading={isLoading}
              size="lg"
              type="submit"
            >
              Import Wallet
            </Button>
          </Dialog.Body>
        </form>
      </FormProvider>
    </ModalContentWrapper>
  );
};
