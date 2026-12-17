import { Button, Popover, useDisclosure } from "@amami/components";

import { FileCopyIcon } from "../../assets/icons";

const COPY_TIMEOUT = 30_000;
const COPIED_POPUP_DURATION = 2000;

export const SecretCopyButton = ({ value }: { value: string }) => {
  const {
    open: isPopoverOpen,
    onOpen: setIsPopoverOpen,
    onClose: setIsPopoverClose,
  } = useDisclosure();

  const handleCopy = () => {
    window.electronAPI.clipboardWriteText(value);
    setIsPopoverOpen();

    setTimeout(() => {
      setIsPopoverClose();
    }, COPIED_POPUP_DURATION);

    setTimeout(() => {
      window.electronAPI.clipboardClear();
    }, COPY_TIMEOUT);
  };

  return (
    <Popover.Root
      autoFocus={false}
      closeOnInteractOutside={false}
      open={isPopoverOpen}
      positioning={{ placement: "bottom" }}
    >
      <Popover.Trigger asChild>
        <Button className="inline-full" onClick={handleCopy} variant="outline">
          <FileCopyIcon className="stroke-gray-450" />
          Copy to clipboard
        </Button>
      </Popover.Trigger>
      <Popover.Positioner>
        <Popover.Content className="bg-white">
          <Popover.Arrow className="bg-white" />
          <Popover.Body className="p-[8px_12px]">
            <p className="text-sm font-medium text-black">Copied!</p>
          </Popover.Body>
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  );
};
