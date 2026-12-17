import { type NativeMultisigSigningRequest } from "@amami/core";
import { Button } from "@amami/components";

import { JsonPacketPasteField } from "./JsonPacketPasteField";

export const ParticipantRequestPasteStep = ({
  raw,
  error,
  parsed,
  isChecking,
  onChange,
  onContinue,
}: {
  raw: string;
  error?: string;
  parsed?: NativeMultisigSigningRequest;
  isChecking: boolean;
  onChange: (value: string) => void;
  onContinue: () => void;
}) => (
  <>
    <p className="mbe-4 text-sm text-gray-400">
      Paste the signing request JSON the coordinator sent you. It starts with{" "}
      <span className="font-mono text-xs">native-multisig-request</span>.
    </p>
    <JsonPacketPasteField
      error={error}
      label="Signing request JSON"
      onChange={onChange}
      placeholder='{"type":"native-multisig-request",...}'
      testId="native-signing-request-input"
      value={raw}
    />
    <Button
      className="mbs-4 inline-full"
      data-testid="continue-signing-request-button"
      disabled={!parsed || isChecking}
      loading={isChecking}
      onClick={onContinue}
      size="lg"
      type="button"
    >
      Continue
    </Button>
  </>
);
