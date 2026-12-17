import { Dialog, Portal, useDisclosure, useStepHistory } from "@amami/components";
import { useImplicitAccounts } from "@amami/state";
import { useRef, useState } from "react";

import { ModalBackButton } from "../ModalBackButton";
import { ConnectOptions } from "./connectOptions/ConnectOptions";
import { ConnectOrCreate } from "./connectOrCreate/ConnectOrCreate";
import { DerivationPath } from "./derivationPath/DerivationPath";
import { Eula } from "./eula/Eula";
import { FakeAccount } from "./FakeAccount";
import { MasterPassword } from "./masterPassword/MasterPassword";
import { NameAccount } from "./nameAccount/NameAccount";
import { Notice } from "./notice/Notice";
import { type OnboardingStep } from "./OnboardingStep";
import { RestoreBackupFile } from "./restoreBackupFile/RestoreBackupFile";
import { RestoreLedger } from "./restoreLedger/RestoreLedger";
import { RestoreMnemonic } from "./restoreMnemonic/RestoreMnemonic";
import { RestoreSecretKey } from "./restoreSecretKey/RestoreSecretKey";
import { ShowSeedphrase } from "./showSeedphrase/ShowSeedphrase";
import { ShowTz4Backup } from "./showTz4Backup/ShowTz4Backup";
import { VerifySeedphrase } from "./verifySeedphrase/VerifySeedphrase";

export const useOnboardingModal = (onModalClose?: () => void) => {
  const { open, onOpen, onClose } = useDisclosure();
  const hasAccounts = useImplicitAccounts().length !== 0;
  const history = useStepHistory<OnboardingStep>({
    type: hasAccounts ? "connectOrCreate" : "eula",
  });
  const { currentStep, goToStep, updateCurrentStep } = history;
  const sessionId = useRef(0);
  const [restoreCompleted, setRestoreCompleted] = useState(false);

  const closeModal = () => {
    sessionId.current += 1;
    setRestoreCompleted(false);
    history.reset();
    if (onModalClose) {
      onModalClose();
    }
    onClose();
  };

  const openModal = () => {
    sessionId.current += 1;
    setRestoreCompleted(false);
    history.reset();
    onOpen();
  };

  const getStepPage = () => {
    const currentSessionId = sessionId.current;
    const safeGoToStep = (step: OnboardingStep) => {
      if (sessionId.current === currentSessionId) {
        goToStep(step);
      }
    };

    switch (currentStep.type) {
      case "eula":
        return <Eula goToStep={safeGoToStep} />;
      case "connectOrCreate":
        return <ConnectOrCreate goToStep={safeGoToStep} />;
      case "connectOptions":
        return <ConnectOptions goToStep={safeGoToStep} />;
      case "notice":
        return <Notice goToStep={safeGoToStep} />;
      case "restoreMnemonic":
        return <RestoreMnemonic goToStep={safeGoToStep} />;
      case "restoreBackup":
        return <RestoreBackupFile onRestoreComplete={() => setRestoreCompleted(true)} />;
      case "showSeedphrase":
        return <ShowSeedphrase goToStep={safeGoToStep} {...currentStep} />;
      case "verifySeedphrase":
        return <VerifySeedphrase goToStep={safeGoToStep} {...currentStep} />;
      case "nameAccount":
        return <NameAccount goToStep={safeGoToStep} {...currentStep} />;
      case "derivationPath":
        return (
          <DerivationPath
            goToStep={safeGoToStep}
            onCurveChange={curve => {
              if (sessionId.current !== currentSessionId) {
                return;
              }
              updateCurrentStep({ ...currentStep, account: { ...currentStep.account, curve } });
            }}
            {...currentStep}
          />
        );
      case "restoreLedger":
        return <RestoreLedger closeModal={closeModal} {...currentStep} />;
      case "masterPassword":
        return <MasterPassword goToStep={safeGoToStep} onClose={closeModal} {...currentStep} />;
      case "showTz4Backup":
        return (
          <ShowTz4Backup
            account={currentStep.account}
            encryptedSecretKey={currentStep.encryptedSecretKey}
            onClose={closeModal}
            secretKey={currentStep.secretKey}
          />
        );
      case "fakeAccount":
        return <FakeAccount onClose={onClose} />;
      case "restoreSecretKey":
        return <RestoreSecretKey goToStep={safeGoToStep} />;
    }
  };

  const isTz4BackupStep = currentStep.type === "showTz4Backup";
  const isCloseBlocked = restoreCompleted || isTz4BackupStep;

  return {
    modalElement: (
      <Dialog.Root
        closeOnEscape={!isCloseBlocked}
        closeOnInteractOutside={false}
        onOpenChange={e => {
          if (!e.open && !isCloseBlocked) {
            closeModal();
          }
        }}
        open={open}
        placement="center"
      >
        <Portal>
          {hasAccounts && <Dialog.Backdrop />}
          <Dialog.Positioner>
            <Dialog.Content>
              {!isCloseBlocked && !history.atInitialStep && (
                <ModalBackButton onClick={history.goBack} />
              )}
              {!isCloseBlocked && (
                <Dialog.CloseTrigger aria-label="Close" onClick={closeModal} />
              )}
              {getStepPage()}
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    ),

    onOpen: openModal,
  };
};
