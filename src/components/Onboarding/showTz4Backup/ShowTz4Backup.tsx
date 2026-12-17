import { Button } from "@amami/components";
import { useState } from "react";

import { EyeIcon, EyeSlashIcon, KeyIcon } from "../../../assets/icons";
import { useToast } from "../../../hooks/useToast";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { SecretCopyButton } from "../SecretCopyButton";

export const ShowTz4Backup = ({
  secretKey,
  onClose,
}: {
  secretKey: string;
  onClose: () => void;
}) => {
  const [isHidden, setIsHidden] = useState(true);
  const toast = useToast();

  const onConfirm = () => {
    toast({ description: "Account successfully created!", status: "success" });
    onClose();
  };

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
          Anyone with this key controls the tz4 account.
        </p>
        <Button className="mbs-2 inline-full" onClick={onConfirm} size="lg">
          OK, I've saved it
        </Button>
      </div>
    </ModalContentWrapper>
  );
};
