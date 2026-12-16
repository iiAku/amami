import { useAsyncActionHandler } from "@amami/state";
import { Button, Dialog, useDynamicModalContext } from "@amami/components";

import { WarningIcon } from "../assets/icons";
import { ModalHeader } from "./ModalHeader";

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
        <ModalHeader
          icon={<WarningIcon />}
          iconTone="warning"
          subtitle={description}
          subtitleTestId="description"
          title={title}
        />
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
