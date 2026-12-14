import {
  BACKUP_PASSWORD_REQUIRED_ERROR,
  type Backup,
  parseBackupFile,
  restoreBackupFile,
  useAsyncActionHandler,
  useImplicitAccounts,
} from "@amami/state";
import { Button, Dialog, Field, Input } from "@amami/components";
import { CustomError } from "@amami/utils";

import { type SyntheticEvent, useState } from "react";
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
  const [lockedFileContent, setLockedFileContent] = useState<string>();
  const [password, setPassword] = useState("");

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

  const prepareAndApply = async (content: string, filePassword?: string) => {
    let prepared: Backup;
    try {
      prepared = await parseBackupFile(content, filePassword);
    } catch (error) {
      if (error instanceof CustomError && error.message === BACKUP_PASSWORD_REQUIRED_ERROR) {
        setLockedFileContent(content);
        return;
      }
      throw error;
    }
    setLockedFileContent(undefined);

    if (accountsExist) {
      setPreparedBackup(prepared);
      setStep("confirm");
      return;
    }

    await applyBackup(prepared);
  };

  const onSubmit = ({ file }: FormFields) =>
    handleAsyncAction(async () => {
      await prepareAndApply(await file[0].text());
    });

  const onPasswordSubmit = (event: SyntheticEvent) => {
    event.preventDefault();
    void handleAsyncAction(async () => {
      await prepareAndApply(lockedFileContent ?? "", password);
    });
  };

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

  if (lockedFileContent) {
    return (
      <ModalContentWrapper
        icon={<RotateIcon />}
        subtitle="This backup is encrypted."
        title="Enter Backup Password"
      >
        <form onSubmit={onPasswordSubmit} style={{ width: "100%" }}>
          <Dialog.Body>
            <Field.Root invalid={!password}>
              <FormLabel>Password</FormLabel>
              <Input
                data-testid="backup-password-input"
                autoComplete="off"
                onChange={event => setPassword(event.target.value)}
                type="password"
                value={password}
              />
            </Field.Root>
            <Button
              className="mbs-8 inline-full"
              disabled={!password || isLoading}
              loading={isLoading}
              size="lg"
              type="submit"
            >
              Unlock Backup
            </Button>
          </Dialog.Body>
        </form>
      </ModalContentWrapper>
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
