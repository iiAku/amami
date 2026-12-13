import {
  BeaconMessageType,
  type BeaconRequestOutputMessage,
  NetworkType,
  type PermissionRequestOutput,
  PermissionScope,
  type SignPayloadRequestOutput,
  SigningType,
  TezosOperationType,
} from "@tezos-x/octez.connect-wallet";
import { estimate, makeAccountOperations, mockImplicitAccount } from "@amami/core";
import {
  type AmamiStore,
  WalletClient,
  addTestAccount,
  beaconActions,
  makeStore,
  mockToast,
} from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { mockImplicitAddress } from "@amami/tezos";
import { CustomError } from "@amami/utils";

import { useHandleBeaconMessage } from "./useHandleBeaconMessage";
import { BatchSignPage } from "../../components/SendFlow/Beacon/BatchSignPage";
import { BeaconSignPage } from "../../components/SendFlow/Beacon/BeaconSignPage";
import { act, dynamicModalContextMock, renderHook, screen, waitFor } from "../../mocks/testUtils";

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  estimate: vi.fn(),
}));

const SENDER_ID = "mockSenderId";
const SCOPES = [PermissionScope.SIGN, PermissionScope.OPERATION_REQUEST];

const account = mockImplicitAccount(1);

const permissionRequestMessage: PermissionRequestOutput = {
  appMetadata: { name: "mockDappName", senderId: SENDER_ID },
  id: "mockMessageId",
  network: { type: NetworkType.MAINNET },
  scopes: [PermissionScope.SIGN],
  senderId: SENDER_ID,
  type: BeaconMessageType.PermissionRequest,
  version: "2",
};

let store: AmamiStore;

const addConnection = ({
  accountPkh = account.address.pkh,
  networkName = NetworkType.MAINNET,
  scopes = SCOPES,
}: {
  accountPkh?: string;
  networkName?: string;
  scopes?: PermissionScope[];
} = {}) =>
  store.dispatch(
    beaconActions.addConnection({
      dAppId: SENDER_ID,
      accountPkh,
      networkType: NetworkType.MAINNET,
      networkName,
      scopes,
    })
  );

beforeEach(() => {
  store = makeStore();
  addTestAccount(store, account);
  addConnection();
  vi.spyOn(WalletClient, "respond").mockResolvedValue(undefined);
});

describe("<useHandleBeaconMessage />", () => {
  describe("permission request", () => {
    it("opens a PermissionRequestModal", async () => {
      const message = permissionRequestMessage;

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await screen.findByText("Permission Request");
    });

    it("sends an error response to the dapp on close", async () => {
      const message = permissionRequestMessage;

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await screen.findByText("Permission Request");

      act(() => screen.getByRole("button", { name: "Close" }).click());
      await waitFor(() => expect(WalletClient.respond).toHaveBeenCalled());

      expect(WalletClient.respond).toHaveBeenCalledWith({
        errorType: "NOT_GRANTED_ERROR",
        id: "mockMessageId",
        type: "error",
      });
      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith(
          expect.objectContaining({ status: "info", title: "Connection cancelled" })
        )
      );
    });

    it("sends an error response to the dapp on cancel", async () => {
      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(permissionRequestMessage));

      await screen.findByText("Permission Request");

      act(() => screen.getByRole("button", { name: "Cancel" }).click());
      await waitFor(() => expect(WalletClient.respond).toHaveBeenCalled());

      expect(WalletClient.respond).toHaveBeenCalledWith({
        errorType: "NOT_GRANTED_ERROR",
        id: "mockMessageId",
        type: "error",
      });
    });
  });

  describe("sign payload request", () => {
    it("opens a SignPayloadRequestModal", async () => {
      const message: SignPayloadRequestOutput = {
        payload: "mockPayload",
        sourceAddress: account.address.pkh,
        appMetadata: { name: "mockDappName", senderId: SENDER_ID },
        id: "mockMessageId",
        signingType: SigningType.RAW,
        senderId: SENDER_ID,
        type: BeaconMessageType.SignPayloadRequest,
        version: "2",
      };

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await screen.findByRole("heading", { name: "Signature request" });
      expect(await screen.findByTitle("mockDappName")).toBeVisible();
    });

    it("sends an error response to the dapp on close", async () => {
      const message: SignPayloadRequestOutput = {
        payload: "mockPayload",
        sourceAddress: account.address.pkh,
        appMetadata: { name: "mockDappName", senderId: SENDER_ID },
        id: "mockMessageId",
        signingType: SigningType.RAW,
        senderId: SENDER_ID,
        type: BeaconMessageType.SignPayloadRequest,
        version: "2",
      };

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await screen.findByRole("heading", { name: "Signature request" });

      act(() => screen.getByRole("button", { name: "Close" }).click());
      await waitFor(() => expect(WalletClient.respond).toHaveBeenCalled());

      expect(WalletClient.respond).toHaveBeenCalledWith({
        errorType: "ABORTED_ERROR",
        id: "mockMessageId",
        type: "error",
      });
    });

    it("denies a payload from an account that was not granted", async () => {
      const message: SignPayloadRequestOutput = {
        payload: "mockPayload",
        sourceAddress: mockImplicitAddress(2).pkh,
        appMetadata: { name: "mockDappName", senderId: SENDER_ID },
        id: "mockMessageId",
        signingType: SigningType.RAW,
        senderId: SENDER_ID,
        type: BeaconMessageType.SignPayloadRequest,
        version: "2",
      };

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith({
          description:
            "Error while processing Beacon request: This dApp is not allowed to use the selected account.",
          status: "error",
          isClosable: true,
        })
      );
      expect(WalletClient.respond).toHaveBeenCalledWith({
        errorType: "NOT_GRANTED_ERROR",
        id: "mockMessageId",
        type: "error",
      });
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });

    it("doesn't open a payload modal when the account is not owned", async () => {
      const notOwnedPkh = mockImplicitAddress(3).pkh;
      addConnection({ accountPkh: notOwnedPkh });

      const message: SignPayloadRequestOutput = {
        payload: "mockPayload",
        sourceAddress: notOwnedPkh,
        appMetadata: { name: "mockDappName", senderId: SENDER_ID },
        id: "mockMessageId",
        signingType: SigningType.RAW,
        senderId: SENDER_ID,
        type: BeaconMessageType.SignPayloadRequest,
        version: "2",
      };

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith({
          description: `Error while processing Beacon request: Unknown account: ${notOwnedPkh}`,
          status: "error",
          isClosable: true,
        })
      );
      expect(WalletClient.respond).toHaveBeenCalledWith({
        errorType: "NO_PRIVATE_KEY_FOUND_ERROR",
        id: "mockMessageId",
        type: "error",
      });
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });

    it("denies a payload when the connection lacks the sign scope", async () => {
      addConnection({ scopes: [PermissionScope.OPERATION_REQUEST] });

      const message: SignPayloadRequestOutput = {
        payload: "mockPayload",
        sourceAddress: account.address.pkh,
        appMetadata: { name: "mockDappName", senderId: SENDER_ID },
        id: "mockMessageId",
        signingType: SigningType.RAW,
        senderId: SENDER_ID,
        type: BeaconMessageType.SignPayloadRequest,
        version: "2",
      };

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith({
          description:
            "Error while processing Beacon request: This dApp does not have permission to request this operation.",
          status: "error",
          isClosable: true,
        })
      );
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });

    it("asks the dApp to reconnect when the connection has no scopes", async () => {
      addConnection({ scopes: [] });

      const message: SignPayloadRequestOutput = {
        payload: "mockPayload",
        sourceAddress: account.address.pkh,
        appMetadata: { name: "mockDappName", senderId: SENDER_ID },
        id: "mockMessageId",
        signingType: SigningType.RAW,
        senderId: SENDER_ID,
        type: BeaconMessageType.SignPayloadRequest,
        version: "2",
      };

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith({
          description:
            "Error while processing Beacon request: This dApp needs to reconnect to update its permissions.",
          status: "error",
          isClosable: true,
        })
      );
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });

    it("denies a payload when the dApp is not connected", async () => {
      const message: SignPayloadRequestOutput = {
        payload: "mockPayload",
        sourceAddress: account.address.pkh,
        appMetadata: { name: "mockDappName", senderId: "otherSenderId" },
        id: "mockMessageId",
        signingType: SigningType.RAW,
        senderId: "otherSenderId",
        type: BeaconMessageType.SignPayloadRequest,
        version: "2",
      };

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith({
          description:
            "Error while processing Beacon request: This dApp is not connected to the wallet. Reconnect it and try again.",
          status: "error",
          isClosable: true,
        })
      );
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });
  });

  it("displays an error on an unknown Beacon request", async () => {
    const message = {
      type: BeaconMessageType.BlockchainRequest,
    } as unknown as BeaconRequestOutputMessage;

    const {
      result: { current: handleMessage },
    } = renderHook(() => useHandleBeaconMessage(), { store });

    act(() => handleMessage(message));

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith({
        description:
          "Error while processing Beacon request: Unknown Beacon message type: blockchain_request",
        status: "error",
        isClosable: true,
      })
    );
    expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
  });

  describe("operation request", () => {
    it("doesn't open a modal on an empty operation details", async () => {
      const message = {
        type: BeaconMessageType.OperationRequest,
        operationDetails: [],
        sourceAddress: account.address.pkh,
        network: { type: NetworkType.MAINNET },
        senderId: SENDER_ID,
        id: "mockMessageId",
      } as unknown as BeaconRequestOutputMessage;

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith({
          description: "Error while processing Beacon request: Empty operation details!",
          status: "error",
          isClosable: true,
        })
      );
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });

    it("doesn't open a modal on an unknown operation type", async () => {
      const message = {
        type: BeaconMessageType.OperationRequest,
        operationDetails: [{ kind: TezosOperationType.ACTIVATE_ACCOUNT }],
        sourceAddress: account.address.pkh,
        network: { type: NetworkType.MAINNET },
        senderId: SENDER_ID,
        id: "mockMessageId",
      } as unknown as BeaconRequestOutputMessage;

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith({
          description:
            "Error while processing Beacon request: Unsupported operation kind: activate_account",
          status: "error",
          isClosable: true,
        })
      );
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });

    it("doesn't open a modal when account is not owned", async () => {
      const notOwnedPkh = mockImplicitAddress(3).pkh;
      addConnection({ accountPkh: notOwnedPkh });

      const message: BeaconRequestOutputMessage = {
        type: BeaconMessageType.OperationRequest,
        operationDetails: [
          {
            kind: TezosOperationType.TRANSACTION,
            amount: "1",
            destination: mockImplicitAddress(2).pkh,
          },
        ],

        senderId: "mockSenderId",
        id: "mockMessageId",
        network: { type: NetworkType.MAINNET },
        appMetadata: { name: "mockDappName", senderId: "mockSenderId" },
        sourceAddress: notOwnedPkh,
      };

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith({
          description: `Error while processing Beacon request: Unknown account: ${notOwnedPkh}`,
          status: "error",
          isClosable: true,
        })
      );
      expect(WalletClient.respond).toHaveBeenCalledWith({
        errorType: "NO_PRIVATE_KEY_FOUND_ERROR",
        id: "mockMessageId",
        type: "error",
      });
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });

    it("denies an operation from an account that was not granted", async () => {
      const message: BeaconRequestOutputMessage = {
        type: BeaconMessageType.OperationRequest,
        operationDetails: [
          {
            kind: TezosOperationType.TRANSACTION,
            amount: "1",
            destination: mockImplicitAddress(2).pkh,
          },
        ],
        senderId: SENDER_ID,
        id: "mockMessageId",
        network: { type: NetworkType.MAINNET },
        appMetadata: { name: "mockDappName", senderId: SENDER_ID },
        sourceAddress: mockImplicitAddress(2).pkh,
      };

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith({
          description:
            "Error while processing Beacon request: This dApp is not allowed to use the selected account.",
          status: "error",
          isClosable: true,
        })
      );
      expect(WalletClient.respond).toHaveBeenCalledWith({
        errorType: "NOT_GRANTED_ERROR",
        id: "mockMessageId",
        type: "error",
      });
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });

    it("denies an operation when the connection lacks the operation scope", async () => {
      addConnection({ scopes: [PermissionScope.SIGN] });

      const message: BeaconRequestOutputMessage = {
        type: BeaconMessageType.OperationRequest,
        operationDetails: [
          {
            kind: TezosOperationType.TRANSACTION,
            amount: "1",
            destination: mockImplicitAddress(2).pkh,
          },
        ],
        senderId: SENDER_ID,
        id: "mockMessageId",
        network: { type: NetworkType.MAINNET },
        appMetadata: { name: "mockDappName", senderId: SENDER_ID },
        sourceAddress: account.address.pkh,
      };

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith({
          description:
            "Error while processing Beacon request: This dApp does not have permission to request this operation.",
          status: "error",
          isClosable: true,
        })
      );
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });

    it("denies an operation on a network that was not granted", async () => {
      addConnection({ networkName: NetworkType.SHADOWNET });

      const message: BeaconRequestOutputMessage = {
        type: BeaconMessageType.OperationRequest,
        operationDetails: [
          {
            kind: TezosOperationType.TRANSACTION,
            amount: "1",
            destination: mockImplicitAddress(2).pkh,
          },
        ],
        senderId: SENDER_ID,
        id: "mockMessageId",
        network: { type: NetworkType.MAINNET },
        appMetadata: { name: "mockDappName", senderId: SENDER_ID },
        sourceAddress: account.address.pkh,
      };

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith({
          description:
            "Error while processing Beacon request: This dApp is not allowed to use the selected network.",
          status: "error",
          isClosable: true,
        })
      );
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });

    it("doesn't open a modal on an error while estimating the fee", async () => {
      vi.mocked(estimate).mockRejectedValueOnce(new CustomError("Something went very wrong!"));

      const message: BeaconRequestOutputMessage = {
        type: BeaconMessageType.OperationRequest,
        operationDetails: [
          {
            kind: TezosOperationType.TRANSACTION,
            amount: "1",
            destination: mockImplicitAddress(2).pkh,
          },
        ],

        senderId: "mockSenderId",
        id: "mockMessageId",
        network: { type: NetworkType.MAINNET },
        appMetadata: { name: "mockDappName", senderId: "mockSenderId" },
        sourceAddress: account.address.pkh,
      };

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await waitFor(() =>
        expect(mockToast).toHaveBeenCalledWith({
          description: "Error while processing Beacon request: Something went very wrong!",
          status: "error",
          isClosable: true,
        })
      );
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });

    it("doesn't open a modal when the network is unknown", async () => {
      const message: BeaconRequestOutputMessage = {
        type: BeaconMessageType.OperationRequest,
        operationDetails: [],
        senderId: "mockSenderId",
        id: "mockMessageId",
        network: { type: "Whatever" as any },
        appMetadata: { name: "mockDappName", senderId: "mockSenderId" },
        sourceAddress: account.address.pkh,
      };

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          description:
            'Error while processing Beacon request: Got Beacon request from an unknown network: {"type":"Whatever"}. Please add it to the networks list and retry.',
          status: "error",
          isClosable: true,
        });
      });

      expect(WalletClient.respond).toHaveBeenCalledWith({
        errorType: "NETWORK_NOT_SUPPORTED",
        id: "mockMessageId",
        type: "error",
      });
      expect(dynamicModalContextMock.openWith).not.toHaveBeenCalled();
    });

    describe("single operation", () => {
      it("opens a modal with the BeaconSignPage for 1 operation", async () => {
        vi.mocked(estimate).mockResolvedValueOnce({
          ...makeAccountOperations(account, account, [
            { type: "tez", amount: "1", recipient: mockImplicitAddress(2) },
          ]),
          estimates: [executeParams()],
        });

        const message: BeaconRequestOutputMessage = {
          type: BeaconMessageType.OperationRequest,
          operationDetails: [
            {
              kind: TezosOperationType.TRANSACTION,
              amount: "1",
              destination: mockImplicitAddress(2).pkh,
            },
          ],

          senderId: "mockSenderId",
          id: "mockMessageId",
          network: { type: NetworkType.MAINNET },
          appMetadata: { name: "mockDappName", senderId: "mockSenderId" },
          sourceAddress: account.address.pkh,
        };

        const {
          result: { current: handleMessage },
        } = renderHook(() => useHandleBeaconMessage(), { store });

        act(() => handleMessage(message));

        await waitFor(() =>
          expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
            <BeaconSignPage
              message={message}
              operation={{
                ...makeAccountOperations(account, account, [
                  { type: "tez", amount: "1", recipient: mockImplicitAddress(2) },
                ]),
                estimates: [executeParams()],
              }}
            />,
            { onClose: expect.any(Function), size: "sm" }
          )
        );
        expect(mockToast).not.toHaveBeenCalled();
      });

      it("sends an error response to the dapp on close", async () => {
        vi.mocked(estimate).mockResolvedValueOnce({
          ...makeAccountOperations(account, account, [
            { type: "tez", amount: "1", recipient: mockImplicitAddress(2) },
          ]),
          estimates: [executeParams()],
        });

        const message: BeaconRequestOutputMessage = {
          type: BeaconMessageType.OperationRequest,
          operationDetails: [
            {
              kind: TezosOperationType.TRANSACTION,
              amount: "1",
              destination: mockImplicitAddress(2).pkh,
            },
          ],

          senderId: "mockSenderId",
          id: "mockMessageId",
          network: { type: NetworkType.MAINNET },
          appMetadata: { name: "mockDappName", senderId: "mockSenderId" },
          sourceAddress: account.address.pkh,
        };

        const {
          result: { current: handleMessage },
        } = renderHook(() => useHandleBeaconMessage(), { store });

        act(() => handleMessage(message));

        await waitFor(() => expect(dynamicModalContextMock.openWith).toHaveBeenCalledTimes(1));

        act(() => screen.getByRole("button", { name: "Close" }).click());
        await waitFor(() => expect(WalletClient.respond).toHaveBeenCalled());

        expect(WalletClient.respond).toHaveBeenCalledWith({
          errorType: "ABORTED_ERROR",
          id: "mockMessageId",
          type: "error",
        });
      });
    });

    describe("batch operation", () => {
      it("opens a modal with the BatchSignPage for multiple operations", async () => {
        vi.mocked(estimate).mockResolvedValueOnce({
          ...makeAccountOperations(account, account, [
            { type: "tez", amount: "1", recipient: mockImplicitAddress(2) },
            { type: "tez", amount: "1", recipient: mockImplicitAddress(2) },
          ]),
          estimates: [executeParams()],
        });

        const message: BeaconRequestOutputMessage = {
          type: BeaconMessageType.OperationRequest,
          operationDetails: [
            {
              kind: TezosOperationType.TRANSACTION,
              amount: "1",
              destination: mockImplicitAddress(2).pkh,
            },
            {
              kind: TezosOperationType.TRANSACTION,
              amount: "1",
              destination: mockImplicitAddress(2).pkh,
            },
          ],

          senderId: "mockSenderId",
          id: "mockMessageId",
          network: { type: NetworkType.MAINNET },
          appMetadata: { name: "mockDappName", senderId: "mockSenderId" },
          sourceAddress: account.address.pkh,
        };

        const {
          result: { current: handleMessage },
        } = renderHook(() => useHandleBeaconMessage(), { store });

        act(() => handleMessage(message));

        await waitFor(() =>
          expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
            <BatchSignPage
              message={message}
              operation={{
                ...makeAccountOperations(account, account, [
                  { type: "tez", amount: "1", recipient: mockImplicitAddress(2) },
                  { type: "tez", amount: "1", recipient: mockImplicitAddress(2) },
                ]),
                estimates: [executeParams()],
              }}
            />,
            { onClose: expect.any(Function), size: "xl" }
          )
        );
        expect(mockToast).not.toHaveBeenCalled();
      });
    });

    it("sends an error response to the dapp on close", async () => {
      vi.mocked(estimate).mockResolvedValueOnce({
        ...makeAccountOperations(account, account, [
          { type: "tez", amount: "1", recipient: mockImplicitAddress(2) },
        ]),
        estimates: [executeParams()],
      });

      const message: BeaconRequestOutputMessage = {
        type: BeaconMessageType.OperationRequest,
        operationDetails: [
          {
            kind: TezosOperationType.TRANSACTION,
            amount: "1",
            destination: mockImplicitAddress(2).pkh,
          },
        ],

        senderId: "mockSenderId",
        id: "mockMessageId",
        network: { type: NetworkType.MAINNET },
        appMetadata: { name: "mockDappName", senderId: "mockSenderId" },
        sourceAddress: account.address.pkh,
      };

      const {
        result: { current: handleMessage },
      } = renderHook(() => useHandleBeaconMessage(), { store });

      act(() => handleMessage(message));

      await waitFor(() => expect(dynamicModalContextMock.openWith).toHaveBeenCalledTimes(1));

      act(() => screen.getByRole("button", { name: "Close" }).click());
      await waitFor(() => expect(WalletClient.respond).toHaveBeenCalled());

      expect(WalletClient.respond).toHaveBeenCalledWith({
        errorType: "ABORTED_ERROR",
        id: "mockMessageId",
        type: "error",
      });
    });
  });
});
