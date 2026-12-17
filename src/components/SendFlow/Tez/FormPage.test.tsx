import {
  estimate,
  makeAccountOperations,
  mockImplicitAccount,
  mockMnemonicAccount,
  mockMultisigAccount,
  mockNativeMultisigAccount,
} from "@amami/core";
import {
  type AmamiStore,
  addTestAccount,
  makeStore,
  mockToast,
  networksActions,
} from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { SHADOWNET } from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { Dialog, Portal } from "@amami/components";

import { FormPage, type FormValues } from "./FormPage";
import { SignPage } from "./SignPage";
import {
  act,
  dynamicModalContextMock,
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../../mocks/testUtils";
import { type FormPageProps } from "../utils";

const fixture = (props: FormPageProps<FormValues> = {}) => (
  <Dialog.Root
    onOpenChange={e => {
      if (!e.open) {
      }
    }}
    open={true}
  >
    <Portal>
      <FormPage {...props} />
    </Portal>
  </Dialog.Root>
);

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  estimate: vi.fn(),
}));

const isAccountRevealedOnChainMock = vi.hoisted(() => vi.fn());

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  isAccountRevealedOnChain: isAccountRevealedOnChainMock,
}));

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  isAccountRevealedOnChainMock.mockReset().mockResolvedValue(false);
});

describe("<Form />", () => {
  describe("default values", () => {
    it("renders an empty form by default", () => {
      render(fixture(), { store });

      expect(screen.getByLabelText("From")).toHaveValue("");
      expect(screen.getByLabelText("From")).toBeEnabled();
      expect(screen.getByTestId("real-address-input-recipient")).toHaveValue("");
      expect(screen.getByLabelText("Amount")).toHaveValue(null);
    });

    it("renders a form with a prefilled sender", () => {
      render(fixture({ sender: mockImplicitAccount(0) }), { store });

      expect(screen.getByTestId("real-address-input-sender")).toHaveValue(
        mockImplicitAccount(0).address.pkh
      );
    });

    it("renders a form with default form values", async () => {
      render(
        fixture({
          form: {
            sender: mockImplicitAccount(0).address.pkh,
            prettyAmount: "1",
            recipient: mockImplicitAccount(1).address.pkh,
          },
        }),
        { store }
      );

      await waitFor(() =>
        expect(screen.getByTestId("real-address-input-sender")).toHaveValue(
          mockImplicitAccount(0).address.pkh
        )
      );
      expect(screen.getByTestId("real-address-input-recipient")).toHaveValue(
        mockImplicitAccount(1).address.pkh
      );
      expect(screen.getByLabelText("Amount")).toHaveValue(1);
    });

    it("renders a form with default form values but disabled sender if it's provided", async () => {
      render(
        fixture({
          form: {
            sender: mockImplicitAccount(0).address.pkh,
            prettyAmount: "1",
            recipient: mockImplicitAccount(1).address.pkh,
          },
          sender: mockImplicitAccount(0),
        }),
        { store }
      );

      await waitFor(() =>
        expect(screen.getByTestId("real-address-input-sender")).toHaveValue(
          mockImplicitAccount(0).address.pkh
        )
      );
      expect(screen.getByTestId("real-address-input-recipient")).toHaveValue(
        mockImplicitAccount(1).address.pkh
      );
      expect(screen.getByLabelText("Amount")).toHaveValue(1);
    });

    it("renders a form with prefilled recipient", async () => {
      render(
        fixture({
          form: {
            sender: "",
            prettyAmount: "",
            recipient: mockImplicitAccount(1).address.pkh,
          },
        }),
        { store }
      );

      await waitFor(() =>
        expect(screen.getByTestId("real-address-input-recipient")).toHaveValue(
          mockImplicitAccount(1).address.pkh
        )
      );
    });
  });

  // TODO: add custom matchers for the fields so that this code doesn't have to be repeated over and over again
  describe("validations", () => {
    describe("From", () => {
      it("is required", async () => {
        render(fixture(), { store });

        fireEvent.blur(screen.getByLabelText("From"));
        await waitFor(() =>
          expect(screen.getByTestId("from-error")).toHaveTextContent("Invalid address or contact")
        );
      });

      it("allows only owned accounts", async () => {
        addTestAccount(store, mockMnemonicAccount(0));
        render(fixture(), { store });

        fireEvent.change(screen.getByLabelText("From"), {
          target: { value: mockImplicitAccount(1).address.pkh },
        });
        await waitFor(() =>
          expect(screen.getByTestId("from-error")).toHaveTextContent("Invalid address or contact")
        );

        fireEvent.change(screen.getByLabelText("From"), {
          target: { value: mockImplicitAccount(0).address.pkh },
        });

        await waitFor(() => expect(screen.queryByTestId("from-error")).not.toBeInTheDocument());
      });

      it("allows owned multisig accounts", async () => {
        addTestAccount(store, mockMultisigAccount(0));
        render(fixture(), { store });

        fireEvent.change(screen.getByLabelText("From"), {
          target: { value: mockMultisigAccount(1).address.pkh },
        });
        await waitFor(() =>
          expect(screen.getByTestId("from-error")).toHaveTextContent("Invalid address or contact")
        );

        fireEvent.change(screen.getByLabelText("From"), {
          target: { value: mockMultisigAccount(0).address.pkh },
        });

        await waitFor(() => expect(screen.queryByTestId("from-error")).not.toBeInTheDocument());
      });
    });

    describe("To", () => {
      it("is required", async () => {
        render(fixture(), { store });

        fireEvent.blur(screen.getByLabelText("To"));
        await waitFor(() =>
          expect(screen.getByTestId("recipient-error")).toHaveTextContent(
            "Invalid address or contact"
          )
        );
      });

      it("allows only valid addresses", async () => {
        render(fixture(), { store });

        fireEvent.change(screen.getByLabelText("To"), {
          target: { value: "invalid" },
        });
        await waitFor(() =>
          expect(screen.getByTestId("recipient-error")).toHaveTextContent(
            "Invalid address or contact"
          )
        );

        fireEvent.change(screen.getByLabelText("To"), {
          target: { value: mockImplicitAccount(0).address.pkh },
        });

        await waitFor(() =>
          expect(screen.queryByTestId("recipient-error")).not.toBeInTheDocument()
        );
      });
    });

    describe("Amount", () => {
      it("is required", async () => {
        render(fixture(), { store });

        fireEvent.blur(screen.getByLabelText("Amount"));
        await waitFor(() =>
          expect(screen.getByTestId("amount-error")).toHaveTextContent("Amount is required")
        );
      });
    });
  });

  it("shows the selected network and transfer flow in the Send header", () => {
    store.dispatch(networksActions.setCurrent(SHADOWNET));

    render(fixture(), { store });

    expect(screen.getByTestId("network")).toHaveTextContent("Shadownet");
    expect(screen.getByTestId("outgoing-arrow-icon")).toBeVisible();
    expect(screen.getByTestId("arrow-down-icon")).toBeInTheDocument();
    expect(screen.getByText("Amount")).toHaveClass("font-mono", "text-xs");
    expect(screen.getByText("From")).toHaveClass("font-mono", "text-xs");
    expect(screen.getByText("To")).toHaveClass("font-mono", "text-xs");
  });

  describe("single transaction", () => {
    beforeEach(() => {
      addTestAccount(store, mockMnemonicAccount(0));
      addTestAccount(store, mockMultisigAccount(0));
    });

    it("opens the reveal proof modal instead of estimating for an unrevealed native multisig", async () => {
      const user = userEvent.setup();
      const native = mockNativeMultisigAccount(0, { proof: undefined });
      addTestAccount(store, native);
      isAccountRevealedOnChainMock.mockResolvedValue(false);
      render(
        fixture({
          form: {
            sender: native.address.pkh,
            recipient: mockImplicitAccount(1).address.pkh,
            prettyAmount: "1",
          },
        }),
        { store }
      );
      const submitButton = screen.getByText("Preview");
      await waitFor(() => expect(submitButton).toBeEnabled());

      await act(() => user.click(submitButton));

      expect(await screen.findByTestId("sign-page-header")).toHaveTextContent("Reveal Multisig");
      expect(estimate).not.toHaveBeenCalled();
    });

    it("shows a toast if estimation fails", async () => {
      const user = userEvent.setup();
      render(
        fixture({
          form: {
            sender: mockImplicitAccount(0).address.pkh,
            recipient: mockImplicitAccount(1).address.pkh,
            prettyAmount: "1",
          },
        }),
        { store }
      );
      const submitButton = screen.getByText("Preview");
      await waitFor(() => expect(submitButton).toBeEnabled());
      const estimateMock = vi.mocked(estimate);
      estimateMock.mockRejectedValue(new CustomError("Some error occurred"));

      await act(() => user.click(submitButton));

      expect(estimateMock).toHaveBeenCalledTimes(1);
      expect(mockToast).toHaveBeenCalledWith({
        description: "Some error occurred",
        status: "error",
        isClosable: true,
      });
    });

    it.each([mockImplicitAccount(0), mockMultisigAccount(0)])(
      "opens a sign page if estimation succeeds",
      async sender => {
        const user = userEvent.setup();
        render(
          fixture({
            form: {
              sender: sender.address.pkh,
              recipient: mockImplicitAccount(1).address.pkh,
              prettyAmount: "1",
            },
          }),
          { store }
        );
        const submitButton = screen.getByText("Preview");
        await waitFor(() => expect(submitButton).toBeEnabled());

        const operations = {
          ...makeAccountOperations(sender, mockImplicitAccount(0), [
            {
              type: "tez",
              amount: "1000000",
              recipient: mockImplicitAccount(1).address,
            },
          ]),
          estimates: [executeParams()],
        };

        vi.mocked(estimate).mockResolvedValueOnce(operations);
        await act(() => user.click(submitButton));

        expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
          <SignPage
            data={undefined}
            goBack={expect.any(Function)}
            mode="single"
            operations={operations}
          />,
          { size: "sm" }
        );

        const signPage = dynamicModalContextMock.openWith.mock.calls.at(-1)?.[0];
        if (!signPage) {
          throw new Error("Expected the sign page to open");
        }

        await act(async () => signPage.props.goBack());

        expect(dynamicModalContextMock.openWith).toHaveBeenLastCalledWith(
          expect.anything(),
          { size: "md" }
        );
        expect(mockToast).not.toHaveBeenCalled();
      }
    );
  });
});
