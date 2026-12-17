import { type ImplicitAccount } from "@amami/core";
import { Button } from "@amami/components";

import { FormErrorMessage } from "../../../FormErrorMessage";
import { JsonPacketBox } from "./JsonPacketBox";
import { WizardAccountSelect } from "./WizardAccountSelect";

export const ParticipantProofFragmentStep = ({
  localAccounts,
  selectedPkh,
  onSelectAccount,
  selectedHasFragment,
  allFragmentsReady,
  generatedCount,
  fragmentJson,
  isLoading,
  onGenerate,
  onContinue,
}: {
  localAccounts: ImplicitAccount[];
  selectedPkh: string;
  onSelectAccount: (pkh: string) => void;
  selectedHasFragment: boolean;
  allFragmentsReady: boolean;
  generatedCount: number;
  fragmentJson?: string;
  isLoading: boolean;
  onGenerate: (pkh: string) => void;
  onContinue: () => void;
}) => {
  if (localAccounts.length === 0) {
    return (
      <FormErrorMessage data-testid="no-local-participant-error">
        No local tz4 account matches a participant in this multisig. Import your participant
        tz4 account first.
      </FormErrorMessage>
    );
  }

  const selectedAccount =
    localAccounts.find(candidate => candidate.address.pkh === selectedPkh) ??
    localAccounts[0];

  return (
    <>
      <p className="mbe-4 text-sm text-gray-400">
        Generate your proof fragment for the multisig group key and send it to the
        coordinator.
      </p>

      {localAccounts.length > 1 && (
        <WizardAccountSelect
          accounts={localAccounts}
          label="Signing as participant"
          onChange={onSelectAccount}
          testId="participant-fragment-account-select"
          value={selectedPkh}
        />
      )}

      <p
        className="mbs-3 text-xs text-gray-450"
        data-testid="participant-fragment-progress"
      >
        {generatedCount} of {localAccounts.length} local participant fragments generated
      </p>

      {fragmentJson && (
        <>
          <div className="mbs-4">
            <JsonPacketBox
              copyLabel="Copy proof fragment JSON"
              testId="native-proof-fragment-json"
              title={`Proof fragment for ${selectedAccount.label}`}
              value={fragmentJson}
            />
          </div>
          <p className="mbs-3 text-xs text-gray-450">
            The coordinator will paste this JSON to aggregate the reveal proof. Continue to
            enter the final JSON when you receive it, or complete it later from Pending.
          </p>
        </>
      )}

      {generatedCount > 0 && (
        <Button
          className="mbs-4 inline-full"
          data-testid="participant-fragment-continue"
          disabled={!allFragmentsReady}
          onClick={onContinue}
          size="lg"
          type="button"
        >
          Continue
        </Button>
      )}

      {!selectedHasFragment && (
        <Button
          className="mbs-2 inline-full"
          data-testid="generate-participant-fragment"
          disabled={!selectedPkh || isLoading}
          onClick={() => onGenerate(selectedPkh)}
          size="lg"
          type="button"
          variant={fragmentJson ? "secondary" : "primary"}
        >
          Generate fragment
        </Button>
      )}
    </>
  );
};
