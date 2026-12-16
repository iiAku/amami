import { Dialog } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";

import { type ComponentProps, type ReactElement, type ReactNode } from "react";

import { ModalHeader } from "../ModalHeader";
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
      <ModalHeader icon={icon} subtitle={subTitle} title={title} />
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
