import {
  estimate,
  makeAccountOperations,
  mockContractOrigination,
  mockImplicitAccount,
  mockMnemonicAccount,
} from "@amami/core";
import { contract, makeStorageJSON } from "@amami/multisig";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { mockContractAddress, mockImplicitAddress } from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";

import { type FormValues } from "./FormValues";
import { SelectApproversFormPage } from "./SelectApproversFormPage";
import { SignTransactionFormPage } from "./SignTransactionFormPage";
import {
  act,
  dynamicModalContextMock,
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../../mocks/testUtils";

const MULTISIG_NAME = "Multisig Account Name";
const SENDER = mockMnemonicAccount(0);
const goBackSpy = vi.fn();

const fixture = (formValues?: FormValues) => {
  const values = {
    name: MULTISIG_NAME,
    ...formValues,
  };
  return (
    <Dialog.Root
      onOpenChange={e => {
        if (!e.open) {
        }
      }}
      open={true}
    >
      <Portal>
        <SelectApproversFormPage form={values as any} goBack={goBackSpy} sender={SENDER} />
      </Portal>
    </Dialog.Root>
  );
};

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  estimate: vi.fn(),
}));

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  [mockMnemonicAccount(0), mockMnemonicAccount(1), mockMnemonicAccount(2)].forEach(account =>
    addTestAccount(store, account)
  );
});

describe("SelectApproversFormPage", () => {
  it("does not link to the tz4 guide for contract multisigs", () => {
    render(fixture(), { store });

    expect(
      screen.queryByRole("link", { name: "Learn more about tz4 addresses" })
    ).not.toBeInTheDocument();
  });

  it("links to the tz4 guide for native multisigs", () => {
    render(
      <Dialog.Root open={true}>
        <Portal>
          <SelectApproversFormPage
            form={{ name: MULTISIG_NAME } as any}
            goBack={goBackSpy}
            kind="native"
            sender={SENDER}
          />
        </Portal>
      </Dialog.Root>,
      { store }
    );

    const link = screen.getByRole("link", { name: "Learn more about tz4 addresses" });
    expect(link).toHaveAttribute("href", "https://amami.jtez.xyz/tz4");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("has a title", () => {
    render(fixture(), { store });

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Select Approvers");
  });

  it("has a subtitle", () => {
    render(fixture(), { store });

    expect(
      screen.getByText(
        "Select the participants of the contract and choose the minimum number of approvals."
      )
    ).toBeInTheDocument();
  });

  describe("back button", () => {
    it("calls the goBack function on click", async () => {
      const user = userEvent.setup();
      render(fixture(), { store });

      await act(() => user.click(screen.getByTestId("back-button")));
      expect(goBackSpy).toHaveBeenCalled();
    });
  });

  describe("approvers", () => {
    describe("add button", () => {
      it("adds a new approver field", async () => {
        const user = userEvent.setup();
        render(fixture(), { store });

        const addSignerButton = screen.getByRole("button", {
          name: "+ Add Approver",
        });
        await act(() => user.click(addSignerButton));

        expect(screen.getAllByTestId(/^address-autocomplete-signer/)).toHaveLength(2);
        expect(screen.getAllByTestId(/^address-autocomplete-signer/)).toHaveLength(2);

        await act(() => user.click(addSignerButton));

        expect(screen.getAllByTestId(/^address-autocomplete-signer/)).toHaveLength(3);
      });
    });

    describe("remove button", () => {
      it("is hidden when there is only one approver", () => {
        render(fixture(), { store });

        expect(screen.queryByTestId(/remove-signer-/)).not.toBeInTheDocument();
      });

      it("appears when you have 2+ approvers", async () => {
        const user = userEvent.setup();
        render(fixture(), { store });

        const addSignerButton = screen.getByRole("button", {
          name: "+ Add Approver",
        });

        await act(() => user.click(addSignerButton));

        expect(screen.getAllByTestId(/remove-signer-/)).toHaveLength(2);
      });

      it("removes the correct approver", async () => {
        const user = userEvent.setup();
        render(fixture(), { store });
        const addSignerButton = screen.getByRole("button", {
          name: "+ Add Approver",
        });

        await act(() => user.click(addSignerButton));
        await act(() => user.click(addSignerButton));

        expect(screen.getAllByTestId(/^address-autocomplete-signers/)).toHaveLength(3);

        await act(() =>
          user.type(
            screen.getByLabelText("Select 1st approver"),
            mockImplicitAccount(0).address.pkh
          )
        );
        await act(() =>
          user.type(screen.getByLabelText("2nd approver"), mockImplicitAddress(1).pkh)
        );
        await act(() =>
          user.type(screen.getByLabelText("3rd approver"), mockImplicitAddress(2).pkh)
        );

        expect(screen.getAllByTestId(/remove-signer-/)).toHaveLength(3);

        await act(() => user.click(screen.getByTestId("remove-signer-1")));

        expect(screen.getAllByTestId(/^address-autocomplete-signers/)).toHaveLength(2);
        expect(screen.getByTestId("real-address-input-signers.0.val")).toHaveValue(
          mockImplicitAccount(0).address.pkh
        );
        expect(screen.getByTestId("real-address-input-signers.1.val")).toHaveValue(
          mockImplicitAddress(2).pkh
        );
      });
    });

    it("renders a selected approver with the full-address tile used by Send", async () => {
      const user = userEvent.setup();
      render(fixture(), { store });
      const address = mockImplicitAccount(0).address.pkh;

      await act(() => user.type(screen.getByLabelText("Select 1st approver"), address));

      expect(screen.getByTestId("selected-address-content")).toHaveClass(
        "flex-1",
        "min-inline-0"
      );
      expect(screen.getByTestId("address-tile-full-address")).toHaveAttribute("title", address);
      expect(screen.getByTestId("address-tile-visible-address")).toHaveTextContent(address);
    });

    it("doesn't allow non-tz addresses", async () => {
      const user = userEvent.setup();
      render(fixture(), { store });

      await act(() =>
        user.type(screen.getByLabelText("Select 1st approver"), mockContractAddress(0).pkh)
      );

      expect(screen.getByTestId("signer-0-error")).toHaveTextContent(
        "Signer must be valid TZ address"
      );
    });

    it("clears the duplicate error and enables review when the duplicate is removed", async () => {
      const user = userEvent.setup();
      render(fixture(), { store });

      const addSignerButton = screen.getByRole("button", {
        name: "+ Add Approver",
      });
      await act(() => user.click(addSignerButton));

      const duplicateAddress = mockImplicitAddress(1).pkh;
      await act(() => user.type(screen.getByLabelText("Select 1st approver"), duplicateAddress));
      await act(() => user.type(screen.getByLabelText("2nd approver"), duplicateAddress));

      expect(screen.getByTestId("signer-0-error")).toHaveTextContent("Duplicate approver");
      expect(screen.getByTestId("signer-1-error")).toHaveTextContent("Duplicate approver");
      expect(screen.getByText("Review")).toBeDisabled();

      await act(() => user.click(screen.getByTestId("remove-signer-1")));

      expect(screen.queryByText("Duplicate approver")).not.toBeInTheDocument();
      expect(screen.getByText("Review")).toBeEnabled();
    });

    it("doesn't allow duplications", async () => {
      const user = userEvent.setup();
      render(fixture(), { store });

      const addSignerButton = screen.getByRole("button", {
        name: "+ Add Approver",
      });
      await act(() => user.click(addSignerButton));
      await act(() =>
        user.type(screen.getByLabelText("Select 1st approver"), mockImplicitAddress(1).pkh)
      );
      await act(() => user.type(screen.getByLabelText("2nd approver"), mockImplicitAddress(1).pkh));

      expect(screen.getByTestId("signer-1-error")).toHaveTextContent("Duplicate approver");
      expect(screen.getByTestId("signer-1-error")).toHaveTextContent("Duplicate approver");
      expect(screen.getByTestId("signer-1-error")).toHaveTextContent("Duplicate approver");
    });
  });

  describe("threshold", () => {
    it("doesn't allow values < 1", async () => {
      render(fixture(), { store });

      fireEvent.change(screen.getByTestId("threshold-input"), {
        target: { value: "0" },
      });
      fireEvent.blur(screen.getByTestId("threshold-input"));

      await waitFor(() => {
        expect(screen.getByTestId("threshold-error")).toHaveTextContent(
          "Min no. of approvals is 1"
        );
      });
    });

    it("doesn't allow values above the number of approvers", async () => {
      render(fixture(), { store });

      fireEvent.change(screen.getByTestId("threshold-input"), {
        target: { value: "2" },
      });
      fireEvent.blur(screen.getByTestId("threshold-input"));
      await waitFor(() => {
        expect(screen.getByTestId("threshold-error")).toHaveTextContent(
          "Max no. of approvals is 1"
        );
      });

      const addSignerButton = screen.getByRole("button", {
        name: "+ Add Approver",
      });
      fireEvent.click(addSignerButton);
      fireEvent.change(screen.getByTestId("threshold-input"), {
        target: { value: "3" },
      });
      fireEvent.blur(screen.getByTestId("threshold-input"));

      await waitFor(() =>
        expect(screen.getByTestId("threshold-error")).toHaveTextContent("Max no. of approvals is 2")
      );
    });

    it("shows the correct max threshold", async () => {
      const user = userEvent.setup();
      render(fixture(), { store });

      expect(screen.getByTestId("max-signers")).toHaveTextContent("out of 1");

      const addSignerButton = screen.getByRole("button", {
        name: "+ Add Approver",
      });
      await act(() => user.click(addSignerButton));

      expect(screen.getByTestId("max-signers")).toHaveTextContent("out of 2");
    });
  });

  describe("prefilled form", () => {
    it("can be rendered with preselected values", async () => {
      render(
        fixture({
          name: "Test account",
          sender: mockImplicitAccount(1).address.pkh,
          signers: [
            { val: mockImplicitAccount(0).address.pkh },
            { val: mockImplicitAccount(1).address.pkh },
          ],

          threshold: 2,
        }),
        { store }
      );

      expect(screen.getByTestId("real-address-input-signers.0.val")).toHaveValue(
        mockImplicitAccount(0).address.pkh
      );
      expect(screen.getByTestId("real-address-input-signers.1.val")).toHaveValue(
        mockImplicitAccount(1).address.pkh
      );
      expect(screen.getByTestId("threshold-input")).toHaveValue(2);

      await waitFor(() => expect(screen.getByText("Review")).toBeEnabled());
    });

    it("builds operation that can be submitted from the next step", async () => {
      const user = userEvent.setup();
      const sender = mockImplicitAccount(1);
      render(
        fixture({
          name: "Test account",
          sender: sender.address.pkh,
          signers: [
            { val: mockImplicitAccount(0).address.pkh },
            { val: mockImplicitAccount(1).address.pkh },
          ],

          threshold: 1,
        }),
        { store }
      );

      const operations = {
        ...makeAccountOperations(sender, sender, [
          mockContractOrigination(
            1, // sender id
            makeStorageJSON(
              sender.address.pkh,
              [mockImplicitAccount(0).address.pkh, mockImplicitAddress(1).pkh],
              "1"
            ),
            contract
          ),
        ]),
        estimates: [executeParams({ fee: 100 })],
      };

      vi.mocked(estimate).mockResolvedValueOnce(operations);

      const reviewButton = screen.getByText("Review");
      await waitFor(() => expect(reviewButton).toBeEnabled());
      await act(() => user.click(reviewButton));

      expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
        <SignTransactionFormPage
          data={{
            sender: sender.address.pkh,
            threshold: 1,
            signers: [{ val: mockImplicitAddress(0).pkh }, { val: mockImplicitAddress(1).pkh }],
            name: "Test account",
          }}
          goBack={expect.any(Function)}
          mode="single"
          operations={operations}
        />,
        { size: "sm" }
      );
    });
  });

  describe("empty form", () => {
    it("builds operation that can be submitted from the next step", async () => {
      render(fixture(), { store });

      // select values
      const addSignerButton = screen.getByRole("button", {
        name: "+ Add Approver",
      });
      fireEvent.click(addSignerButton);
      await waitFor(() =>
        expect(screen.getAllByTestId(/^address-autocomplete-signer/)).toHaveLength(2)
      );
      fireEvent.change(screen.getByLabelText("Select 1st approver"), {
        target: { value: mockImplicitAddress(1).pkh },
      });
      fireEvent.change(screen.getByLabelText("2nd approver"), {
        target: { value: mockImplicitAddress(2).pkh },
      });
      fireEvent.change(screen.getByTestId("threshold-input"), {
        target: { value: "2" },
      });

      // open sign form
      const reviewButton = screen.getByText("Review");
      await waitFor(() => expect(reviewButton).toBeEnabled());
      fireEvent.click(reviewButton);

      const operations = {
        ...makeAccountOperations(SENDER, SENDER, [
          mockContractOrigination(
            0, // sender id
            makeStorageJSON(
              SENDER.address.pkh,
              [mockImplicitAccount(1).address.pkh, mockImplicitAddress(2).pkh],
              "2"
            ),
            contract
          ),
        ]),
        estimates: [executeParams({ fee: 100 })],
      };
      vi.mocked(estimate).mockResolvedValueOnce(operations);

      await waitFor(() =>
        expect(dynamicModalContextMock.openWith).toHaveBeenCalledWith(
          <SignTransactionFormPage
            data={{
              sender: SENDER.address.pkh,
              threshold: 2,
              signers: [{ val: mockImplicitAddress(1).pkh }, { val: mockImplicitAddress(2).pkh }],
              name: MULTISIG_NAME,
            }}
            goBack={expect.any(Function)}
            mode="single"
            operations={operations}
          />,
          { size: "sm" }
        )
      );
    });
  });
});
