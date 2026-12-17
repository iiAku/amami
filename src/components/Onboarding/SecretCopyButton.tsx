import { Button, Popover, useDisclosure } from "@amami/components";
import { useEffect, useRef } from "react";

import { FileCopyIcon } from "../../assets/icons";
import { getElectronAPI } from "../../utils/electron-api";

const COPY_TIMEOUT = 30_000;
const COPIED_POPUP_DURATION = 2000;

export const SecretCopyButton = ({ value }: { value: string }) => {
  const {
    open: isPopoverOpen,
    onOpen: setIsPopoverOpen,
    onClose: setIsPopoverClose,
  } = useDisclosure();
  const popoverTimeoutRef = useRef<number | undefined>(undefined);
  const clipboardTimeoutRef = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      if (popoverTimeoutRef.current !== undefined) {
        window.clearTimeout(popoverTimeoutRef.current);
      }
    },
    []
  );

  const handleCopy = () => {
    const api = getElectronAPI();
    if (api) {
      api.clipboardWriteText(value);
    } else {
      const browserClipboard = (navigator as unknown as { clipboard?: Clipboard }).clipboard;
      if (browserClipboard) {
        void browserClipboard.writeText(value).catch(() => undefined);
      }
    }
    setIsPopoverOpen();

    if (popoverTimeoutRef.current !== undefined) {
      window.clearTimeout(popoverTimeoutRef.current);
    }
    if (clipboardTimeoutRef.current !== undefined) {
      window.clearTimeout(clipboardTimeoutRef.current);
    }

    popoverTimeoutRef.current = window.setTimeout(() => {
      setIsPopoverClose();
      popoverTimeoutRef.current = undefined;
    }, COPIED_POPUP_DURATION);

    clipboardTimeoutRef.current = window.setTimeout(() => {
      getElectronAPI()?.clipboardClear();
      clipboardTimeoutRef.current = undefined;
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
