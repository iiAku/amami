import { type SecretKeyAccount } from "@amami/core";
import { type EncryptedData } from "@amami/crypto";
import { useAsyncActionHandler, useSavePreparedSecretKeyAccount } from "@amami/state";
import { Button, Checkbox } from "@amami/components";
import { useState } from "react";

import { EyeIcon, EyeSlashIcon, KeyIcon } from "../../../assets/icons";
import { useToast } from "../../../hooks/useToast";
import { Tz4LearnMoreLink } from "../../Tz4LearnMoreLink";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { SecretCopyButton } from "../SecretCopyButton";

export const ShowTz4Backup = ({
  secretKey,
  account,
  encryptedSecretKey,
  onClose,
}: {
  secretKey: string;
  account: SecretKeyAccount;
  encryptedSecretKey: EncryptedData;
  onClose: () => void;
}) => {
  const [isHidden, setIsHidden] = useState(true);
  const [isBackupConfirmed, setIsBackupConfirmed] = useState(false);
  const savePreparedSecretKeyAccount = useSavePreparedSecretKeyAccount();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();

  const onConfirm = () =>
    handleAsyncAction(async () => {
      await savePreparedSecretKeyAccount({ account, encryptedSecretKey });
      toast({ description: "tz4 address created!", status: "success" });
      onClose();
    });

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle="Save this tz4 secret key somewhere safe. It is not derived from your seed phrase and Amami will not show it again."
      title="Record tz4 Secret Key"
    >
      <div className="flex flex-col inline-full">
        <div className="mbe-4 rounded-sm border border-gray-500 p-3">
          <p
            className="font-mono text-sm break-all select-none"
            data-testid="tz4-secret-key"
            style={{ WebkitTextSecurity: isHidden ? "disc" : "none" } as React.CSSProperties}
          >
            {isHidden ? "********" : secretKey}
          </p>
        </div>
        <div className="flex justify-between gap-4 inline-full">
          <Button
            className="inline-full"
            data-testid="show-tz4-secret-key-button"
            onClick={() => setIsHidden(!isHidden)}
            variant="outline"
          >
            {isHidden ? <EyeSlashIcon /> : <EyeIcon />}
            {isHidden ? "Show" : "Hide"} secret key
          </Button>
          <SecretCopyButton value={secretKey} />
        </div>
        <p className="mbs-4 text-center text-xs text-orange">
          Anyone with this key controls the tz4 address.
        </p>
        <Tz4LearnMoreLink className="mbs-3" />
        <Checkbox.Root
          checked={isBackupConfirmed}
          className="mbs-4"
          disabled={isLoading}
          onCheckedChange={({ checked }) => setIsBackupConfirmed(checked)}
        >
          <Checkbox.HiddenInput />
          <Checkbox.Control>
            <Checkbox.Indicator />
          </Checkbox.Control>
          <Checkbox.Label>I have saved this secret key</Checkbox.Label>
        </Checkbox.Root>
        <Button
          className="mbs-2 inline-full"
          disabled={!isBackupConfirmed || isLoading}
          loading={isLoading}
          onClick={onConfirm}
          size="lg"
        >
          OK, I've saved it
        </Button>
      </div>
    </ModalContentWrapper>
  );
};
