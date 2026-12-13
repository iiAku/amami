import { mockMnemonicAccount, rawAccountFixture } from "@amami/core";
import { addTestAccount, assetsActions, makeStore, settingsActions } from "@amami/state";

import { SideNavbar } from "./SideNavbar";
import { render, screen } from "../mocks/testUtils";

const MENU_ITEM_LABELS = [
  "Accounts",
  "NFTs",
  "Operations",
  "Rewards",
  "Tokens",
  "Batch",
  "Address Book",
  "Settings",
  "Help",
];

describe("<SideNavbar />", () => {
  it("renders the side navbar", () => {
    render(<SideNavbar />);

    expect(screen.getByTestId("side-navbar")).toBeVisible();
  });

  it("renders the logo", () => {
    render(<SideNavbar />);

    expect(screen.getByTestId("maki-logo")).toBeInTheDocument();
  });

  it("renders the network selector", () => {
    render(<SideNavbar />);

    expect(screen.getByTestId("network-selector")).toBeInTheDocument();
  });

  it("renders a skeleton while the balance is loading", () => {
    render(<SideNavbar />);

    expect(screen.getByTestId("total-balance")).toBeInTheDocument();
    expect(screen.getByTestId("total-balance-skeleton")).toBeInTheDocument();
  });

  it("renders the balance if available", () => {
    const store = makeStore();
    addTestAccount(store, mockMnemonicAccount(0));
    store.dispatch(assetsActions.updateAccountStates([rawAccountFixture({ balance: 1234567 })]));
    store.dispatch(assetsActions.updateConversionRate(2));
    render(<SideNavbar />, { store });

    expect(screen.getByTestId("total-balance")).toHaveTextContent("1.234567");
    expect(screen.queryByTestId("total-balance-skeleton")).not.toBeInTheDocument();
  });

  it("renders menu item labels", () => {
    render(<SideNavbar />);

    MENU_ITEM_LABELS.forEach(label => {
      expect(screen.getByText(label, { exact: true })).toBeInTheDocument();
    });
  });

  it("hides the sections disabled in settings", () => {
    const store = makeStore();
    store.dispatch(settingsActions.setSectionVisible({ section: "/nfts", visible: false }));
    store.dispatch(settingsActions.setSectionVisible({ section: "/help", visible: false }));

    render(<SideNavbar />, { store });

    expect(screen.queryByText("NFTs")).not.toBeInTheDocument();
    expect(screen.queryByText("Help")).not.toBeInTheDocument();
    expect(screen.getByText("Accounts")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });
});
