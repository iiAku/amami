import { Button, Popover, useDisclosure } from "@amami/components";
import { type PropsWithChildren } from "react";

import { ThreeDotsIcon } from "../assets/icons";

type PopoverMenuProps = PropsWithChildren<{
  placement?: "bottom-start" | "bottom-end";
}>;

export const PopoverMenu = ({ children, placement = "bottom-start" }: PopoverMenuProps) => {
  const { onOpen, onClose, open } = useDisclosure();
  return (
    <Popover.Root
      onOpenChange={e => {
        if (e.open) {
          onOpen();
        } else {
          onClose();
        }
      }}
      open={open}
      positioning={{
        placement,
      }}
    >
      <Popover.Trigger asChild>
        <Button
          className="
            grid shrink-0 place-items-center rounded-full text-gray-300
            transition-transform duration-200 block-8 inline-8
            hover:scale-105 hover:text-green
            active:scale-95
            data-[open=true]:text-green
          "
          aria-expanded={open}
          aria-label="More options"
          data-testid="popover-cta"
          data-open={open}
          unstyled
        >
          <ThreeDotsIcon className="block-5 inline-5" fill="currentColor" stroke="currentColor" />
        </Button>
      </Popover.Trigger>
      <Popover.Positioner>
        <Popover.Content>
          <Popover.Body
            className="rounded-lg"
            onClick={event => {
              if ((event.target as HTMLElement).closest("button")) {
                onClose();
              }
            }}
          >
            {children}
          </Popover.Body>
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  );
};
