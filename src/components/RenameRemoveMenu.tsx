import { Button, Separator } from "@amami/components";
import { type ReactElement } from "react";

import { PopoverMenu } from "./PopoverMenu";
import { EyeSlashIcon, PenIcon, TrashIcon } from "../assets/icons";

const ICON_CLASSES = "stroke-inherit block-4.5 inline-4.5";

export const RenameRemoveMenu = ({
  onRename,
  onRemove,
  onHide,
  onShowAccountInfo,
  onContinueSetup,
  onSignMultisigRequest,
}: {
  onRename: () => void;
  onRemove?: () => void;
  onHide?: () => void;
  onShowAccountInfo?: () => void;
  onContinueSetup?: () => void;
  onSignMultisigRequest?: () => void;
}) => {
  const itemHeight =
    onRemove ||
    onHide ||
    onShowAccountInfo ||
    onContinueSetup ||
    onSignMultisigRequest
      ? "24px"
      : "28px";

  return (
    <div className="flex items-center">
      <PopoverMenu placement="bottom-end">
        <div className="py-0">
          <MenuItem
            height={itemHeight}
            icon={<PenIcon className={ICON_CLASSES} />}
            label="Rename"
            onClick={onRename}
          />
          {onShowAccountInfo && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                label="Public info"
                onClick={onShowAccountInfo}
              />
            </>
          )}
          {onContinueSetup && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                label="Continue setup"
                onClick={onContinueSetup}
                testId="popover-continue-setup"
              />
            </>
          )}
          {onSignMultisigRequest && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                label="Sign multisig request"
                onClick={onSignMultisigRequest}
                testId="popover-sign-multisig-request"
              />
            </>
          )}
          {onHide && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                icon={<EyeSlashIcon className={ICON_CLASSES} />}
                label="Hide"
                onClick={onHide}
                testId="popover-hide"
              />
            </>
          )}
          {onRemove && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                icon={<TrashIcon className={ICON_CLASSES} />}
                label="Remove"
                onClick={onRemove}
                testId="popover-remove"
              />
            </>
          )}
        </div>
      </PopoverMenu>
    </div>
  );
};

const MenuItem = ({
  label,
  icon,
  onClick,
  height,
  testId,
}: {
  label: string;
  icon?: ReactElement;
  onClick: () => void;
  height: string;
  testId?: string;
}) => (
  <Button data-testid={testId} onClick={onClick} style={{ height }} variant="popover">
    <div className="flex items-center">
      <p className={icon ? "me-1" : ""}>{label}</p>
      {icon}
    </div>
  </Button>
);
