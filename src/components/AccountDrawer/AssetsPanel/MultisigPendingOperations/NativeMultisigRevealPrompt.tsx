import { type NativeMultisigAccount } from "@amami/core";
import { Button, useDynamicModalActions } from "@amami/components";

import { NativeMultisigProofModal } from "../../../SendFlow/Multisig/NativeMultisigProofModal";

export const NativeMultisigRevealPrompt = ({
  account,
}: {
  account: NativeMultisigAccount;
}) => {
  const { openWith } = useDynamicModalActions();

  return (
    <div className="mbe-4 rounded-lg border border-gray-800 p-3.5">
      <h2 className="text-sm font-semibold">Reveal required</h2>
      <p className="mbs-1 text-sm text-gray-400">
        Before sending its first operation, every participant must produce a proof of
        possession for the aggregate multisig key.
      </p>
      <Button
        className="mbs-3 inline-full"
        data-testid="collect-native-proof-button"
        onClick={() => openWith(<NativeMultisigProofModal account={account} />, { size: "sm" })}
        size="md"
        type="button"
      >
        Collect reveal proof
      </Button>
    </div>
  );
};
