import {
  type NativeMultisigParticipant,
} from "@amami/core";
import { Button, Input } from "@amami/components";

import { CheckmarkIcon } from "../../../assets/icons";
import { MultisigParticipantRow } from "../../AccountDrawer/AssetsPanel/MultisigPendingOperations/MultisigParticipantRow";

export const NativeMultisigProofFragmentRow = ({
  fragment,
  isOwned,
  isValid,
  onCopyFragment,
  onFragmentChange,
  onGenerateProof,
  participant,
}: {
  fragment: string;
  isOwned: boolean;
  isValid: boolean;
  onCopyFragment: (fragment: string) => void;
  onFragmentChange: (value: string) => void;
  onGenerateProof: () => void;
  participant: NativeMultisigParticipant;
}) => {
  const trimmedFragment = fragment.trim();

  return (
    <MultisigParticipantRow address={participant}>
      {isOwned ? (
        fragment && isValid ? (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-sm text-gray-300">
              <CheckmarkIcon className="block-4 inline-4" />
              Ready
            </div>
            <Button
              data-testid={`copy-fragment-${participant.pkh}`}
              onClick={() => onCopyFragment(fragment)}
              size="sm"
              type="button"
              variant="tertiary"
            >
              Copy fragment
            </Button>
          </div>
        ) : (
          <Button
            data-testid={`generate-proof-${participant.pkh}`}
            onClick={onGenerateProof}
            size="sm"
          >
            Generate proof
          </Button>
        )
      ) : (
        <div className="flex items-center gap-2">
          <Input
            aria-label={`Proof fragment for ${participant.pkh}`}
            className="max-inline-44"
            data-testid={`proof-fragment-${participant.pkh}`}
            onChange={event => onFragmentChange(event.target.value)}
            placeholder="BLsig..."
            size="sm"
            value={fragment}
          />
          {trimmedFragment && isValid && (
            <div className="
              flex shrink-0 items-center gap-1 text-sm text-gray-300
            ">
              <CheckmarkIcon className="block-4 inline-4" />
              Ready
            </div>
          )}
          {trimmedFragment && !isValid && (
            <span
              className="shrink-0 text-xs text-orange"
              data-testid={`proof-fragment-error-${participant.pkh}`}
            >
              Invalid proof
            </span>
          )}
        </div>
      )}
    </MultisigParticipantRow>
  );
};
