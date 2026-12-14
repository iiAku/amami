import { Dialog } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";

import { type ComponentProps, type ReactElement, type ReactNode } from "react";

import { NetworkLabel } from "./FormPageHeader";

/**
 * Shared shell for the delegate/stake flows: modern header with an icon
 * square, title, subtitle, the selected network and a footer action. Pass
 * `formProps` to render the content inside a form.
 */
export const FlowModalShell = ({
  children,
  footer,
  formProps,
  icon,
  subTitle,
  title,
}: {
  children?: ReactNode;
  footer: ReactNode;
  formProps?: ComponentProps<"form"> & { "data-testid"?: string };
  icon: ReactElement;
  subTitle: string;
  title: string;
}) => {
  const network = useSelectedNetwork();

  const content = (
    <>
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
      <Dialog.Body className="mbs-2">
        <div className="mbe-4">
          <NetworkLabel network={network} />
        </div>
        {children}
      </Dialog.Body>
      {footer}
    </>
  );

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        {formProps ? <form {...formProps}>{content}</form> : content}
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
