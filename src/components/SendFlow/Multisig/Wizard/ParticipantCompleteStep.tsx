import { type NativeMultisigAccount, type NativeMultisigReady } from "@amami/core";
import { Button } from "@amami/components";

import { AddressField } from "../../AddressField";
import { JsonPacketPasteField } from "./JsonPacketPasteField";

export const ParticipantCompleteStep = ({
  account,
  raw,
  error,
  parsed,
  isLoading,
  completed,
  onChange,
  onSave,
  onLater,
  onFinish,
}: {
  account: NativeMultisigAccount;
  raw: string;
  error?: string;
  parsed?: NativeMultisigReady;
  isLoading: boolean;
  completed: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
  onLater: () => void;
  onFinish: () => void;
}) => {
  if (completed) {
    return (
      <>
        <div className="mbe-4 rounded-md bg-green/10 p-3">
          <h3 className="text-base font-semibold text-green-light">
            The multisig is ready in your Amami
          </h3>
          <p className="mbs-1 text-sm text-gray-300">
            It now has the reveal proof saved and can sign multisig requests.
          </p>
        </div>
        <AddressField address={account.address} label="Multisig" pkhVisibleChars={10} />
        <Button
          className="mbs-5 inline-full"
          data-testid="finish-participant-setup"
          onClick={onFinish}
          size="lg"
          type="button"
        >
          Finish
        </Button>
      </>
    );
  }

  return (
    <>
      <p className="mbe-4 text-sm text-gray-400">
        Paste the final JSON the coordinator sent you to complete the multisig proof.
      </p>
      <AddressField address={account.address} label="Multisig" pkhVisibleChars={10} />
      <div className="mbs-4">
        <JsonPacketPasteField
          error={error}
          label="Multisig ready JSON"
          onChange={onChange}
          placeholder='{"type":"native-multisig-ready",...}'
          testId="native-ready-input"
          value={raw}
        />
      </div>
      <Button
        className="mbs-4 inline-full"
        data-testid="save-ready-button"
        disabled={!parsed || isLoading}
        loading={isLoading}
        onClick={onSave}
        size="lg"
        type="button"
      >
        Save multisig proof
      </Button>
      <Button
        className="mbs-2 inline-full"
        data-testid="participant-complete-later"
        onClick={onLater}
        size="lg"
        type="button"
        variant="tertiary"
      >
        Complete later
      </Button>
    </>
  );
};
