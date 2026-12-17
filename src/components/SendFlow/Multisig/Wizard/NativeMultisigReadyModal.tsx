import {
  type NativeMultisigAccount,
  createNativeMultisigReady,
  parseNativeMultisigReady,
} from "@amami/core";
import { Button, Dialog } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";
import { getNetworkChainId } from "@amami/tezos";
import { CustomError } from "@amami/utils";

import { useEffect, useState } from "react";

import { KeyIcon } from "../../../../assets/icons";
import { FormErrorMessage } from "../../../FormErrorMessage";
import { FlowPageHeading } from "../../FormPageHeader";
import { JsonPacketBox } from "./JsonPacketBox";

type ReadyJsonState =
  | { status: "loading" }
  | { status: "ready"; json: string }
  | { status: "error"; message: string };

export const NativeMultisigReadyModal = ({
  account,
}: {
  account: NativeMultisigAccount;
}) => {
  const network = useSelectedNetwork();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ReadyJsonState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });

    void getNetworkChainId(network)
      .then(chainId => {
        if (cancelled) {
          return;
        }
        const ready = createNativeMultisigReady(account, {
          networkName: network.name,
          chainId,
          label: account.label,
        });
        const json = JSON.stringify(ready, null, 2);
        parseNativeMultisigReady(json);
        setState({ status: "ready", json });
      })
      .catch(error => {
        if (cancelled) {
          return;
        }
        setState({
          status: "error",
          message:
            error instanceof CustomError
              ? error.message
              : "Could not determine the network chain ID",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [account, attempt, network]);

  return (
    <Dialog.Positioner>
      <Dialog.Content className="flex flex-col" data-testid="native-multisig-ready-modal">
        <Dialog.CloseTrigger aria-label="Close" />
        <FlowPageHeading
          icon={<KeyIcon className="block-6 inline-6" />}
          network={network}
          subTitle="Send this final proof JSON to participants who still need to finish multisig setup."
          title="Final proof"
        />
        <p className="mbs-4 rounded-md bg-gray-800/40 p-3 text-xs text-gray-400">
          This packet contains public keys and the aggregated proof only. It does not contain
          private keys or authorize operations by itself.
        </p>

        {state.status === "loading" && (
          <p
            className="mbs-5 text-sm text-gray-300"
            data-testid="native-ready-regenerate-loading"
            role="status"
          >
            Preparing ready JSON…
          </p>
        )}

        {state.status === "error" && (
          <>
            <FormErrorMessage
              className="mbs-4"
              data-testid="native-ready-regenerate-error"
            >
              {state.message}
            </FormErrorMessage>
            <Button
              className="inline-full"
              data-testid="native-ready-regenerate-retry"
              onClick={() => setAttempt(previous => previous + 1)}
              size="md"
              type="button"
              variant="secondary"
            >
              Try again
            </Button>
          </>
        )}

        {state.status === "ready" && (
          <div className="mbs-4">
            <JsonPacketBox
              copyLabel="Copy final proof JSON"
              testId="native-ready-shared-json"
              title="Final proof JSON for participants"
              value={state.json}
            />
          </div>
        )}
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
