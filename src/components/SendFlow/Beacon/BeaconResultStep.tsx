import { type OperationResponseInput } from "@tezos-x/octez.connect-wallet";
import { Dialog, Spinner } from "@amami/components";
import { WalletClient } from "@amami/state";
import { type Network } from "@amami/tezos";

import { useEffect, useRef, useState } from "react";

import { CheckmarkIcon, WarningIcon } from "../../../assets/icons";
import { FlowPageHeading, HeaderWrapper } from "../FormPageHeader";
import { OperationProgress } from "../OperationProgress";
import { OperationResultActions } from "../OperationResultActions";
import { useOperationProgress } from "../useOperationProgress";

type Status = "pending" | "success" | "error";

export const BeaconResultStep = ({
  appName,
  hash,
  network,
  response,
}: {
  appName: string;
  hash: string;
  network: Network;
  response: OperationResponseInput;
}) => {
  const [status, setStatus] = useState<Status>("pending");
  const started = useRef(false);
  const { state } = useOperationProgress(hash, network);

  useEffect(() => {
    if (started.current) {
      return;
    }
    started.current = true;

    WalletClient.respond(response)
      .then(() => setStatus("success"))
      .catch(() => setStatus("error"));
  }, [response]);

  const getMessage = () => {
    switch (status) {
      case "pending":
        return `Notifying ${appName}…`;
      case "success":
        return appName === "the dApp"
          ? "The dApp has been notified."
          : `${appName} has been notified.`;
      case "error":
        return `The transaction is already on-chain, but ${appName} was not notified. Do not retry it from ${appName}; it could be sent twice.`;
    }
  };

  return (
    <Dialog.Positioner>
      <Dialog.Content className="py-5">
        <Dialog.CloseTrigger aria-label="Close" />
        <Dialog.Header>
          <HeaderWrapper compact={true}>
            <FlowPageHeading
              icon={
                status === "pending" ? (
                  <Spinner className="text-gray-300" />
                ) : status === "success" ? (
                  <CheckmarkIcon aria-hidden="true" />
                ) : (
                  <WarningIcon aria-hidden="true" />
                )
              }
              subTitle={getMessage()}
              title="Operation Submitted"
            />
          </HeaderWrapper>
        </Dialog.Header>
        <Dialog.Body>
          <OperationProgress state={state} />
        </Dialog.Body>
        <OperationResultActions hash={hash} network={network} />
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
