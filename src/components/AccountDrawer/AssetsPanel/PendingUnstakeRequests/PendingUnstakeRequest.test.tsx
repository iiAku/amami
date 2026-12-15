import { type AmamiStore, makeStore, networksActions } from "@amami/state";
import { SHADOWNET } from "@amami/tezos";

import { PendingUnstakeRequest } from "./PendingUnstakeRequest";
import { render, screen } from "../../../../mocks/testUtils";

const customNetwork = { ...SHADOWNET, name: "custom" };

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<PendingUnstakeRequest />", () => {
  it("uses the default finalization delay on a custom network without protocol settings", () => {
    store.dispatch(networksActions.upsertNetwork(customNetwork));
    store.dispatch(networksActions.setCurrent(customNetwork));

    render(
      <PendingUnstakeRequest request={{ cycle: 10, amount: 1_000_000, status: "pending" }} />,
      { store }
    );

    expect(screen.getByRole("link", { name: "13" })).toBeInTheDocument();
  });
});
