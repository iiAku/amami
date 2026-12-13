import { useAsyncActionHandler } from "@amami/state";
import { Button, Dialog, useDynamicModalContext } from "@amami/components";

import { WarningIcon } from "../assets/icons";

export const ConfirmationModal = ({
  title,
  description,
  buttonLabel,
  onSubmit,
}: {
  title: string;
  buttonLabel: string;
  description?: string;
  onSubmit: () => unknown;
}) => {
  const { onClose } = useDynamicModalContext();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();

  const onClick = () => {
    void handleAsyncAction(async () => {
      await onSubmit();
      onClose();
    });
  };

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.CloseTrigger aria-label="Close" />
        <Dialog.Header className="flex items-start gap-3 text-start">
          <div className="
            flex shrink-0 items-center justify-center rounded-lg bg-orange/10
            block-11 inline-11
          ">
            <WarningIcon />
          </div>
          <div className="flex-1 pe-8 min-inline-0">
            <h2 className="font-semibold">{title}</h2>
            {description && (
              <p className="mbs-2 text-sm/normal text-gray-400" data-testid="description">
                {description}
              </p>
            )}
          </div>
        </Dialog.Header>
        <Dialog.Footer className="flex gap-3">
          <Button className="flex-1" onClick={onClose} size="lg" variant="secondary">
            Cancel
          </Button>
          <Button
            className="flex-1"
            disabled={isLoading}
            loading={isLoading}
            onClick={onClick}
            size="lg"
            variant="warning"
          >
            {buttonLabel}
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
