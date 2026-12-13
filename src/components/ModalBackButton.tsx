import { IconButton } from "@amami/components";

import { ArrowLeftIcon } from "../assets/icons";

export const ModalBackButton = ({ onClick }: { onClick: () => void }) => (
  <IconButton
    aria-label="Back"
    className="
      absolute inset-s-2.5 inset-bs-2.5 rounded-md bg-transparent p-0
      text-gray-400 block-8 inline-8
      hover:bg-gray-800/70 hover:text-white
    "
    data-testid="back-button"
    onClick={onClick}
    variant="unstyled"
  >
    <ArrowLeftIcon className="block-6 inline-6" />
  </IconButton>
);
