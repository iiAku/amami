import { mockMnemonicAccount } from "@amami/core";
import { makeStore, protocolSettingsActions } from "@amami/state";
import { MAINNET } from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";

import { NoticeModal } from "./NoticeModal";
import { render, screen } from "../../../mocks/testUtils";

const fixture = () => (
  <Dialog.Root open={true}>
    <Portal>
      <NoticeModal account={mockMnemonicAccount(0)} />
    </Portal>
  </Dialog.Root>
);

describe("<Unstake NoticeModal />", () => {
  it("uses the protocol unstake finalization delay", () => {
    render(fixture(), { store: makeStore() });

    expect(
      screen.getByText(/become finalizable after 3 cycles\./)
    ).toBeInTheDocument();
  });

  it("follows updated protocol settings", () => {
    const store = makeStore();
    store.dispatch(
      protocolSettingsActions.update({
        network: MAINNET,
        settings: { unstakeFinalizationDelay: 5, consensusRightsDelay: 2 },
      })
    );

    render(fixture(), { store });

    expect(
      screen.getByText(/become finalizable after 5 cycles\./)
    ).toBeInTheDocument();
  });
});
