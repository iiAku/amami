import {
  BeaconMessageType,
  type OperationRequestOutput,
  type OperationResponseInput,
} from "@tezos-x/octez.connect-wallet";
import { useDynamicModalActions } from "@amami/components";
import { type EstimatedAccountOperations, executeOperations, totalFee } from "@amami/core";
import {
  useAsyncActionHandler,
  useFindNetwork,
  useSelectedNetwork,
} from "@amami/state";
import { type TezosToolkit } from "@taquito/taquito";
import { useForm, useWatch } from "react-hook-form";

import { beaconNetworkName } from "../../../utils/beacon/beacon-network";
import { BeaconResultStep } from "./BeaconResultStep";

export const useSignWithBeacon = (
  operation: EstimatedAccountOperations,
  message: OperationRequestOutput
) => {
  const { isLoading: isSigning, handleAsyncAction } = useAsyncActionHandler();
  const { openWith } = useDynamicModalActions();
  const findNetwork = useFindNetwork();
  const selectedNetwork = useSelectedNetwork();
  const network =
    operation.network ?? findNetwork(beaconNetworkName(message.network)) ?? selectedNetwork;

  const form = useForm({ defaultValues: { executeParams: operation.estimates } });
  const executeParams = useWatch({ control: form.control, name: "executeParams" });

  const onSign = async (tezosToolkit: TezosToolkit) =>
    handleAsyncAction(
      async () => {
        const { opHash } = await executeOperations(
          { ...operation, estimates: form.getValues("executeParams") },
          tezosToolkit
        );

        const response: OperationResponseInput = {
          type: BeaconMessageType.OperationResponse,
          id: message.id,
          transactionHash: opHash,
        };

        return openWith(
          <BeaconResultStep
            appName={message.appMetadata.name || "the dApp"}
            hash={opHash}
            network={network}
            response={response}
          />
        );
      },
      (error: { message: any }) => ({
        description: `Failed to submit operation: ${error.message}`,
      })
    );

  return {
    fee: totalFee(executeParams, operation.revealEstimate),
    isSigning,
    onSign,
    network,
    form,
  };
};
