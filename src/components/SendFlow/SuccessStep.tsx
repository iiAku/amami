import { Dialog } from "@amami/components";
import { type Network } from "@amami/tezos";

import { CheckmarkIcon } from "../../assets/icons";
import { FlowPageHeading } from "./FormPageHeader";
import { OperationProgress, operationProgressMessages } from "./OperationProgress";
import { OperationResultActions } from "./OperationResultActions";
import { useOperationProgress } from "./useOperationProgress";

export const SuccessStep = ({ hash, network }: { hash: string; network: Network }) => {
  const { state } = useOperationProgress(hash, network);

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.CloseTrigger aria-label="Close" />
        <Dialog.Header className="mbe-4">
          <FlowPageHeading
            icon={<CheckmarkIcon aria-hidden="true" />}
            iconClassName="text-green"
            subTitle={operationProgressMessages[state]}
            title="Operation Submitted"
          />
        </Dialog.Header>
        <Dialog.Body>
          <OperationProgress state={state} />
        </Dialog.Body>
        <OperationResultActions hash={hash} network={network} />
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
