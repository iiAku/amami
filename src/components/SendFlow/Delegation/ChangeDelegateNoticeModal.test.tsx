import { mockMnemonicAccount } from "@amami/core";
import { makeStore, protocolSettingsActions } from "@amami/state";
import { MAINNET } from "@amami/tezos";
import { type TzktAlias } from "@amami/tzkt";
import { Dialog, Portal } from "@amami/components";

import { ChangeDelegateNoticeModal } from "./ChangeDelegateNoticeModal";
import { render, screen } from "../../../mocks/testUtils";

const delegate = { address: mockMnemonicAccount(1).address.pkh } as TzktAlias;

const fixture = () => (
  <Dialog.Root open={true}>
    <Portal>
      <ChangeDelegateNoticeModal
        account={mockMnemonicAccount(0)}
        delegate={delegate}
      />
    </Portal>
  </Dialog.Root>
);

describe("<ChangeDelegateNoticeModal />", () => {
  it("uses the protocol unstake finalization delay", () => {
    render(fixture(), { store: makeStore() });

    expect(
      screen.getByText(/will be finalizable after 3 cycles\./)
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
      screen.getByText(/will be finalizable after 5 cycles\./)
    ).toBeInTheDocument();
  });
});
