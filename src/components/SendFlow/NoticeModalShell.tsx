import { Dialog } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";

import { type ReactElement, type ReactNode } from "react";

import { NetworkLabel } from "./FormPageHeader";

/**
 * Shared shell for the delegate/stake notices: modern header with an icon
 * square, title, subtitle, the selected network and a fixed footer action.
 */
export const NoticeModalShell = ({
  children,
  footer,
  icon,
  subTitle,
  title,
}: {
  children?: ReactNode;
  footer: ReactNode;
  icon: ReactElement;
  subTitle: string;
  title: string;
}) => {
  const network = useSelectedNetwork();

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.CloseTrigger aria-label="Close" />
        <Dialog.Header className="flex items-start gap-3 text-start">
          <div className="
            flex shrink-0 items-center justify-center rounded-lg bg-gray-800
            block-11 inline-11
          ">
            {icon}
          </div>
          <div className="flex-1 pe-8 min-inline-0">
            <h2 className="font-semibold">{title}</h2>
            <p className="mbs-2 text-sm/normal text-gray-400">{subTitle}</p>
          </div>
        </Dialog.Header>
        <Dialog.Body className="mbs-5">
          <NetworkLabel network={network} />
          {children}
        </Dialog.Body>
        {footer}
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
