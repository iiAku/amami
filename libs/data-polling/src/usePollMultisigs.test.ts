import { mockMnemonicAccount } from "@amami/core";
import { getRelevantMultisigContracts, multisigsFixture } from "@amami/multisig";
import { addTestAccount, makeStore } from "@amami/state";

import { renderHook, waitFor } from "./testUtils";
import { usePollMultisigs } from "./usePollMultisigs";

vi.mock("@amami/multisig", async () => ({
  ...(await vi.importActual("@amami/multisig")),
  getRelevantMultisigContracts: vi.fn(),
}));

describe("usePollMultisigs", () => {
  it("fetches multisigs and updates the state", async () => {
    const store = makeStore();
    vi.mocked(getRelevantMultisigContracts).mockResolvedValue(multisigsFixture);

    renderHook(() => usePollMultisigs(), { store });

    const expected = [
      { ...multisigsFixture[0], label: "Multisig Account 0", type: "multisig" },
      { ...multisigsFixture[1], label: "Multisig Account 1", type: "multisig" },
      { ...multisigsFixture[2], label: "Multisig Account 2", type: "multisig" },
    ];

    await waitFor(() => expect(store.getState().multisigs.items).toEqual(expected));
    expect(store.getState().multisigs.labelsMap).toEqual(
      Object.fromEntries(
        multisigsFixture.map((multisig, i) => [multisig.address.pkh, expected[i].label])
      )
    );
  });

  it("avoids default labels used by accounts", async () => {
    const store = makeStore();
    addTestAccount(store, mockMnemonicAccount(0, { label: "Multisig Account 0" }));
    vi.mocked(getRelevantMultisigContracts).mockResolvedValue(multisigsFixture);

    renderHook(() => usePollMultisigs(), { store });

    await waitFor(() =>
      expect(store.getState().multisigs.items.map(multisig => multisig.label)).toEqual([
        "Multisig Account 1",
        "Multisig Account 2",
        "Multisig Account 3",
      ])
    );
  });
});
