import {
  mockLedgerAccount,
  mockMnemonicAccount,
  mockSecretKeyAccount,
} from "@amami/core";
import { Dialog, Portal } from "@amami/components";
import { SHADOWNET } from "@amami/tezos";

import { SignPageHeader, headerText, subTitle } from "./SignPageHeader";
import { render, screen } from "../../mocks/testUtils";

const fixture = (props: Parameters<typeof SignPageHeader>[0]) => (
  <Dialog.Root
    onOpenChange={e => {
      if (!e.open) {
      }
    }}
    open={true}
  >
    <Portal>
      <SignPageHeader {...props} />
    </Portal>
  </Dialog.Root>
);

describe("<SignPageHeader />", () => {
  it("uses compact spacing while retaining the shared transaction title", () => {
    render(
      fixture({
        mode: "single",
        operationsType: "implicit",
        signer: mockMnemonicAccount(0),
      })
    );

    expect(screen.getByRole("heading", { name: "Confirm Transaction" })).toBeVisible();
    expect(screen.getByTestId("sign-page-header").parentElement).toHaveClass("pbe-4");
  });

  it("uses the Send-style heading for transaction review", () => {
    render(
      fixture({
        goBack: vi.fn(),
        mode: "single",
        network: SHADOWNET,
        operationsType: "implicit",
        showFlowHeader: true,
        signer: mockMnemonicAccount(0),
      })
    );

    expect(screen.getByRole("heading", { name: "Confirm Transaction" })).toBeVisible();
    expect(screen.getByTestId("outgoing-arrow-icon")).toBeVisible();
    expect(screen.getByTestId("network")).toHaveTextContent("Shadownet");
    expect(screen.getByTestId("outgoing-arrow-icon").parentElement?.parentElement).not.toHaveClass(
      "ps-10"
    );
    expect(screen.getByTestId("back-button")).toHaveClass(
      "block-8",
      "inline-8",
      "p-0",
      "rounded-md",
      "inset-s-2.5",
      "inset-bs-2.5",
      "hover:bg-gray-800/70",
      "hover:text-white"
    );
    expect(screen.getByTestId("back-button").querySelector("svg")).toHaveClass(
      "block-6",
      "inline-6"
    );
    expect(screen.getByLabelText("Close")).toHaveClass(
      "block-8",
      "inline-8",
      "rounded-md",
      "inset-e-2.5",
      "inset-bs-2.5"
    );
  });

  describe("goBack", () => {
    it("is hidden if goBack is not provided", () => {
      render(
        fixture({
          mode: "single",
          operationsType: "implicit",
          signer: mockMnemonicAccount(0),
        })
      );
      expect(screen.queryByTestId("go-back-button")).not.toBeInTheDocument();
    });
  });
});

describe("headerText", () => {
  describe("single operation", () => {
    test("from implicit", () => {
      expect(headerText("implicit", "single")).toBe("Confirm Transaction");
    });

    test("from multisig", () => {
      expect(headerText("proposal", "single")).toBe("Propose Transaction");
    });
  });

  describe("batch operation", () => {
    test("from implicit", () => {
      expect(headerText("implicit", "batch")).toBe("Submit Batch");
    });

    test("from multisig", () => {
      expect(headerText("proposal", "batch")).toBe("Propose Batch");
    });
  });
});

test.each([
  { account: mockLedgerAccount(0), result: undefined },
  {
    account: mockMnemonicAccount(0),
    result: "Enter your password to confirm this transaction.",
  },
  {
    account: mockSecretKeyAccount(0),
    result: "Enter your password to confirm this transaction.",
  },
])("subTitle for $account.type", ({ account, result }) => {
  expect(subTitle(account)).toEqual(result);
});
