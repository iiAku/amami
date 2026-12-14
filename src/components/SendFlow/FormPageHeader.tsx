import { Dialog } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";
import { type Network } from "@amami/tezos";
import { type PropsWithChildren, type ReactNode } from "react";

import { capitalize } from "@amami/utils";

import { OutgoingArrow } from "../../assets/icons";

export const HeaderWrapper = ({
  children,
  className,
  compact = false,
}: PropsWithChildren<{ className?: string; compact?: boolean }>) => (
  <div className={`
    ${compact ? "pbe-4" : "pbe-8"}
    text-center
    ${className ?? ""}
  `}>{children}</div>
);

export const FlowPageHeading = ({
  title,
  subTitle,
  network,
  icon = <OutgoingArrow aria-hidden="true" />,
  iconClassName,
  titleTestId,
}: {
  title: string;
  subTitle?: string;
  network?: Network;
  icon?: ReactNode;
  iconClassName?: string;
  titleTestId?: string;
}) => (
  <>
    <div className="flex items-center gap-3 text-start">
      <div className={`
        flex shrink-0 items-center justify-center rounded-lg bg-gray-800
        block-11 inline-11
        ${iconClassName ?? ""}
      `}>
        {icon}
      </div>
      <div className="flex-1 pe-8 min-inline-0">
        <h2 className="text-2xl font-semibold" data-testid={titleTestId}>{title}</h2>
        {subTitle && <p className="mbs-1 text-sm text-gray-400">{subTitle}</p>}
      </div>
    </div>
    {network && <NetworkLabel network={network} />}
  </>
);

export const NetworkLabel = ({ network }: { network: Network }) => (
  <div className="
    mbs-3 flex items-center justify-between rounded-md bg-gray-800 px-3 py-2
  ">
    <span className="font-mono text-xs text-gray-400">Network</span>
    <span className="text-sm font-medium text-gray-200" data-testid="network">
      {capitalize(network.name)}
    </span>
  </div>
);

const SelectedNetworkHeading = ({ title, subTitle }: { title: string; subTitle: string }) => {
  const network = useSelectedNetwork();

  return <FlowPageHeading network={network} subTitle={subTitle} title={title} />;
};

export const FormPageHeader = ({
  title = "Send",
  subTitle = "Send one or insert into batch",
  showNetwork = false,
}: {
  title?: string;
  subTitle?: string;
  showNetwork?: boolean;
}) => (
  <HeaderWrapper compact={showNetwork}>
    {showNetwork ? (
      <SelectedNetworkHeading subTitle={subTitle} title={title} />
    ) : (
      <>
        <h2 className="text-2xl font-semibold">{title}</h2>
        <p className="mbs-2.5 text-center text-sm text-gray-400">{subTitle}</p>
      </>
    )}
    <Dialog.CloseTrigger aria-label="Close" />
  </HeaderWrapper>
);
