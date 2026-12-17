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
  onSignOperationRequest,
  onSignRevealProof,
  onCollectRevealProof,
}: {
  onRename: () => void;
  onRemove?: () => void;
  onHide?: () => void;
  onShowAccountInfo?: () => void;
  onSignOperationRequest?: () => void;
  onSignRevealProof?: () => void;
  onCollectRevealProof?: () => void;
}) => {
  const itemHeight =
    onRemove ||
    onHide ||
    onShowAccountInfo ||
    onSignOperationRequest ||
    onSignRevealProof ||
    onCollectRevealProof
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
          {onCollectRevealProof && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                label="Collect reveal proof"
                onClick={onCollectRevealProof}
                testId="popover-collect-reveal-proof"
              />
            </>
          )}
          {onSignRevealProof && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                label="Sign reveal proof"
                onClick={onSignRevealProof}
                testId="popover-sign-reveal-proof"
              />
            </>
          )}
          {onSignOperationRequest && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                label="Sign operation request"
                onClick={onSignOperationRequest}
                testId="popover-sign-operation-request"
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
