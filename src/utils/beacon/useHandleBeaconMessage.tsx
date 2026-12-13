import {
  BeaconErrorType,
  BeaconMessageType,
  type BeaconRequestOutputMessage,
  PermissionScope,
} from "@tezos-x/octez.connect-wallet";
import { type DialogSize, useDynamicModalActions } from "@amami/components";
import { type ImplicitAccount, estimate, toAccountOperations } from "@amami/core";
import {
  type DAppBeaconConnectionInfo,
  WalletClient,
  useAppSelector,
  useAsyncActionHandler,
  useFindNetwork,
  useGetImplicitAccountSafe,
  useRemoveBeaconPeerBySenderId,
} from "@amami/state";
import { type Network } from "@amami/tezos";
import { CustomError } from "@amami/utils";

import { PermissionRequestModal } from "./PermissionRequestModal";
import { SignPayloadRequestModal } from "./SignPayloadRequestModal";
import { type BeaconNetworkInfo, beaconNetworkName } from "./beacon-network";
import { BatchSignPage } from "../../components/SendFlow/Beacon/BatchSignPage";
import { BeaconSignPage } from "../../components/SendFlow/Beacon/BeaconSignPage";
import { useToast } from "../../hooks/useToast";

/**
 * @returns a function that handles a beacon message and opens a modal with the appropriate content
 *
 * For operation requests it will also try to convert the operation(s)n to our {@link Operation} format,
 * estimate the fee and open the BeaconSignPage only if it succeeds
 */
export const useHandleBeaconMessage = () => {
  const { openWith } = useDynamicModalActions();
  const { handleAsyncAction } = useAsyncActionHandler();
  const getAccount = useGetImplicitAccountSafe();
  const findNetwork = useFindNetwork();
  const removePeer = useRemoveBeaconPeerBySenderId();
  const toast = useToast();
  const beaconConnections = useAppSelector(state => state.beacon);

  const deny = async (
    message: BeaconRequestOutputMessage,
    reason: string
  ): Promise<never> => {
    await WalletClient.respond({
      id: message.id,
      type: BeaconMessageType.Error,
      errorType: BeaconErrorType.NOT_GRANTED_ERROR,
    }).catch(() => { });

    throw new CustomError(reason);
  };

  const getConnection = async (
    message: BeaconRequestOutputMessage
  ): Promise<DAppBeaconConnectionInfo> => {
    const connection = beaconConnections[message.senderId] as
      | DAppBeaconConnectionInfo
      | undefined;

    if (!connection) {
      return deny(
        message,
        "This dApp is not connected to the wallet. Reconnect it and try again."
      );
    }

    return connection;
  };

  const requireScope = async (
    message: BeaconRequestOutputMessage,
    connection: DAppBeaconConnectionInfo,
    scope: PermissionScope
  ) => {
    if (!connection.scopes.includes(scope)) {
      return deny(
        message,
        connection.scopes.length
          ? "This dApp does not have permission to request this operation."
          : "This dApp needs to reconnect to update its permissions."
      );
    }
  };

  const requireAccount = async (
    message: BeaconRequestOutputMessage,
    connection: DAppBeaconConnectionInfo
  ) => {
    if ("sourceAddress" in message && message.sourceAddress !== connection.accountPkh) {
      return deny(message, "This dApp is not allowed to use the selected account.");
    }
  };

  // we should confirm that we support the network that the beacon request is coming from
  const checkNetwork = ({
    id: messageId,
    network: beaconNetwork,
  }: {
    id: string;
    network: BeaconNetworkInfo;
  }): Network => {
    const network = findNetwork(beaconNetworkName(beaconNetwork));

    if (!network) {
      void WalletClient.respond({
        id: messageId,
        type: BeaconMessageType.Error,
        errorType: BeaconErrorType.NETWORK_NOT_SUPPORTED,
      });
      throw new CustomError(
        `Got Beacon request from an unknown network: ${JSON.stringify(
          beaconNetwork
        )}. Please add it to the networks list and retry.`
      );
    }

    return network;
  };

  return (message: BeaconRequestOutputMessage) => {
    void handleAsyncAction(
      async () => {
        let modal;
        let onClose;
        let modalSize: DialogSize = "md";

        // eslint-disable-next-line @typescript-eslint/switch-exhaustiveness-check
        switch (message.type) {
          case BeaconMessageType.PermissionRequest: {
            const network = checkNetwork(message);
            modal = (
              <PermissionRequestModal request={message} networkName={network.name} />
            );
            onClose = async () => {
              await WalletClient.respond({
                id: message.id,
                type: BeaconMessageType.Error,
                errorType: BeaconErrorType.NOT_GRANTED_ERROR,
              });
              await removePeer(message.senderId);
              toast({
                description: "The dApp was not granted access to your wallet.",
                status: "info",
                title: "Connection cancelled",
              });
            };
            break;
          }
          case BeaconMessageType.SignPayloadRequest: {
            const connection = await getConnection(message);
            await requireScope(message, connection, PermissionScope.SIGN);
            await requireAccount(message, connection);

            const signer = getAccount(message.sourceAddress);
            if (!signer) {
              void WalletClient.respond({
                id: message.id,
                type: BeaconMessageType.Error,
                errorType: BeaconErrorType.NO_PRIVATE_KEY_FOUND_ERROR,
              });
              throw new CustomError(`Unknown account: ${message.sourceAddress}`);
            }

            modal = <SignPayloadRequestModal request={message} signer={signer} />;
            onClose = async () => {
              await WalletClient.respond({
                id: message.id,
                type: BeaconMessageType.Error,
                errorType: BeaconErrorType.ABORTED_ERROR,
              });
              await removePeer(message.senderId);
            };
            break;
          }
          case BeaconMessageType.OperationRequest: {
            const network = checkNetwork(message);
            const connection = await getConnection(message);
            await requireScope(message, connection, PermissionScope.OPERATION_REQUEST);
            await requireAccount(message, connection);

            if (network.name !== connection.networkName) {
              await deny(
                message,
                "This dApp is not allowed to use the selected network."
              );
            }

            const signer = getAccount(message.sourceAddress);
            if (!signer) {
              void WalletClient.respond({
                id: message.id,
                type: BeaconMessageType.Error,
                errorType: BeaconErrorType.NO_PRIVATE_KEY_FOUND_ERROR,
              });
              throw new CustomError(`Unknown account: ${message.sourceAddress}`);
            }
            const operation = toAccountOperations(
              message.operationDetails,
              signer as ImplicitAccount
            );
            const estimatedOperations = await estimate(operation, network);

            if (operation.operations.length === 1) {
              modalSize = "sm";
              modal = <BeaconSignPage message={message} operation={estimatedOperations} />;
            } else {
              modalSize = "md";
              modal = <BatchSignPage message={message} operation={estimatedOperations} />;
            }
            onClose = () =>
              WalletClient.respond({
                id: message.id,
                type: BeaconMessageType.Error,
                errorType: BeaconErrorType.ABORTED_ERROR,
              });

            break;
          }
          default: {
            // TODO: Open a modal with an unknown operation instead

            void WalletClient.respond({
              id: message.id,
              type: BeaconMessageType.Error,
              errorType: BeaconErrorType.UNKNOWN_ERROR,
            });

            throw new CustomError(`Unknown Beacon message type: ${message.type}`);
          }
        }

        return openWith(modal, { onClose, size: modalSize });
      },
      (error: { message: any }) => ({
        description: `Error while processing Beacon request: ${error.message}`,
      })
    );
  };
};
