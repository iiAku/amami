import { expect, test } from "@playwright/test";

import { importMnemonic } from "../../helpers/onboarding";

// Fixed, valid BIP39 phrases so failures are reproducible (test-only seeds).
const MNEMONICS: Record<number, string> = {
  12: "rabbit venture blossom index mansion web sniff plate salad reward vacant enable",
  15: "weather gospel devote eight plastic cable kitten client shock shop safe vacant artwork orchard glance",
  18: "citizen foam fortune pink vessel love baby quick flat lend street win tape unable report saddle galaxy right",
  24: "glory city income swallow act garment novel fringe bread chaos club dolphin when live penalty mirror donate razor dad eyebrow powder trumpet bunker wine",
};

for (const [length, mnemonic] of Object.entries(MNEMONICS)) {
  const name = `Imported ${length}`;

  test(`imports a ${length}-word seed phrase`, async ({ page }) => {
    test.setTimeout(120_000);
    await importMnemonic(page, { mnemonic, name });

    await expect(page.getByText(name, { exact: true })).toBeVisible();
  });
}
