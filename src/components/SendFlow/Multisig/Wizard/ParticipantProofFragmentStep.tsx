import { type ImplicitAccount } from "@amami/core";
import { Button } from "@amami/components";

import { FormErrorMessage } from "../../../FormErrorMessage";
import { JsonPacketBox } from "./JsonPacketBox";
import { WizardAccountSelect } from "./WizardAccountSelect";

export const ParticipantProofFragmentStep = ({
  localAccounts,
  selectedPkh,
  onSelectAccount,
  fragmentJson,
  isLoading,
  onGenerate,
  onContinue,
}: {
  localAccounts: ImplicitAccount[];
  selectedPkh: string;
  onSelectAccount: (pkh: string) => void;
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

  const options = localAccounts.map(account => ({
    pkh: account.address.pkh,
    label: account.label,
  }));

  return (
    <>
      <p className="mbe-4 text-sm text-gray-400">
        Generate your proof fragment for the multisig group key and send it to the
        coordinator.
      </p>

      {localAccounts.length > 1 && !fragmentJson && (
        <WizardAccountSelect
          label="Signing as participant"
          onChange={onSelectAccount}
          options={options}
          testId="participant-fragment-account-select"
          value={selectedPkh}
        />
      )}

      {fragmentJson ? (
        <>
          <div className="mbs-4">
            <JsonPacketBox
              copyLabel="Copy proof fragment JSON"
              testId="native-proof-fragment-json"
              title="JSON for coordinator"
              value={fragmentJson}
            />
          </div>
          <p className="mbs-3 text-xs text-gray-450">
            The coordinator will paste this JSON to aggregate the reveal proof. Continue to
            enter the final JSON when you receive it, or complete it later from Pending.
          </p>
          <Button
            className="mbs-4 inline-full"
            data-testid="participant-fragment-continue"
            onClick={onContinue}
            size="lg"
            type="button"
          >
            Continue
          </Button>
        </>
      ) : (
        <Button
          className="mbs-5 inline-full"
          data-testid="generate-participant-fragment"
          disabled={!selectedPkh || isLoading}
          onClick={() => onGenerate(selectedPkh)}
          size="lg"
          type="button"
        >
          Generate fragment
        </Button>
      )}
    </>
  );
};
