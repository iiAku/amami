import { mockBlsSecretKeyAccount } from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";
import {
  mockBlsAddress,
  mockBlsAddressB,
  mockBlsProof,
  mockBlsProofB,
  mockBlsPublicKey,
  mockBlsPublicKeyB,
} from "@amami/tezos";

import { useState } from "react";

import {
  fireEvent,
  render,
  screen,
  within,
} from "../../../../mocks/testUtils";

import { WizardAccountSelect } from "./WizardAccountSelect";

const accountA = mockBlsSecretKeyAccount("BLS One", {
  address: mockBlsAddress(),
  pk: mockBlsPublicKey,
  proof: mockBlsProof,
});
const accountB = mockBlsSecretKeyAccount("BLS Two", {
  address: mockBlsAddressB(),
  pk: mockBlsPublicKeyB,
  proof: mockBlsProofB,
});

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  addTestAccount(store, accountA);
  addTestAccount(store, accountB);
});

const Harness = ({ onChange = vi.fn() }: { onChange?: (pkh: string) => void }) => {
  const [value, setValue] = useState(accountA.address.pkh);

  return (
    <WizardAccountSelect
      accounts={[accountA, accountB]}
      label="Your tz4 account"
      onChange={pkh => {
        onChange(pkh);
        setValue(pkh);
      }}
      testId="account-select"
      value={value}
    />
  );
};

describe("<WizardAccountSelect />", () => {
  it("renders the selected account with the default Amami account selector", () => {
    render(<Harness />, { store });

    const select = screen.getByTestId("account-select");
    expect(
      within(select).getByTestId(`selected-address-tile-${accountA.address.pkh}`)
    ).toBeInTheDocument();
    expect(within(select).getByText("BLS One")).toBeInTheDocument();
    expect(within(select).getByTestId("chevron-icon")).toBeInTheDocument();
    expect(screen.queryByLabelText("account")).not.toBeInTheDocument();
  });

  it("lets the user choose another account from the suggestions", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />, { store });

    fireEvent.click(screen.getByTestId(`selected-address-tile-${accountA.address.pkh}`));
    const suggestions = screen.getByTestId("suggestions-list");
    expect(within(suggestions).getAllByRole("listitem")).toHaveLength(2);

    fireEvent.mouseDown(screen.getByTestId(`suggestion-${accountB.address.pkh}`));

    expect(onChange).toHaveBeenCalledWith(accountB.address.pkh);
    const select = screen.getByTestId("account-select");
    expect(
      within(select).getByTestId(`selected-address-tile-${accountB.address.pkh}`)
    ).toBeInTheDocument();
    expect(within(select).getByText("BLS Two")).toBeInTheDocument();
  });
});
