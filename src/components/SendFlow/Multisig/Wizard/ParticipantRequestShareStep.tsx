import { Button } from "@amami/components";

import { JsonPacketBox } from "./JsonPacketBox";

export const ParticipantRequestShareStep = ({
  shareJson,
  hasAnotherLocalParticipant,
  onSignAnotherParticipant,
  onDone,
}: {
  shareJson?: string;
  hasAnotherLocalParticipant: boolean;
  onSignAnotherParticipant: () => void;
  onDone: () => void;
}) => (
  <>
    <p className="mbe-4 text-sm text-gray-400">
      Your signature is ready. Send it to the coordinator. The coordinator will paste this JSON
      to complete the operation.
    </p>
    {shareJson && (
      <JsonPacketBox
        copyLabel="Copy signature JSON"
        testId="native-signature-share-json"
        title="JSON for coordinator"
        value={shareJson}
      />
    )}
    <div className="mbs-4 flex flex-col gap-2">
      <Button
        className="inline-full"
        data-testid="finish-signing-request"
        onClick={onDone}
        size="lg"
        type="button"
      >
        Done
      </Button>
      {hasAnotherLocalParticipant && (
        <Button
          className="inline-full"
          data-testid="sign-as-another-participant"
          onClick={onSignAnotherParticipant}
          size="md"
          type="button"
          variant="tertiary"
        >
          Sign as another participant
        </Button>
      )}
    </div>
  </>
);
