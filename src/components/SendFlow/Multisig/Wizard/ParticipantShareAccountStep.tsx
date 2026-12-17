import { type ImplicitAccount } from "@amami/core";
import { Button } from "@amami/components";

import { WizardAccountSelect } from "./WizardAccountSelect";
import { JsonPacketBox } from "./JsonPacketBox";

export const ParticipantShareAccountStep = ({
  ownedTz4Accounts,
  selectedPkh,
  onSelectAccount,
  packageJson,
}: {
  ownedTz4Accounts: ImplicitAccount[];
  selectedPkh: string;
  onSelectAccount: (pkh: string) => void;
  packageJson?: string;
}) => {
  const options = ownedTz4Accounts.map(account => ({
    pkh: account.address.pkh,
    label: account.label,
  }));

  return (
    <>
      <p className="mbe-4 text-sm text-gray-400">
        This JSON only contains your address, public key and proof of possession. It never
        contains your private key.
      </p>

      {options.length === 0 ? (
        <p className="mbe-4 text-sm text-orange-light" data-testid="no-tz4-for-package">
          Import or generate a tz4 account first.
        </p>
      ) : (
        <WizardAccountSelect
          label="Your tz4 account"
          onChange={onSelectAccount}
          options={options}
          testId="participant-share-account-select"
          value={selectedPkh}
        />
      )}

      {packageJson && (
        <div className="mbs-4">
          <JsonPacketBox
            copyLabel="Copy participant JSON"
            testId="native-participant-json"
            title="JSON for coordinator"
            value={packageJson}
          />
        </div>
      )}

      <p className="mbs-4 text-xs text-gray-450">
        When the coordinator sends you the invite JSON, come back to this wizard.
      </p>
    </>
  );
};

export const ParticipantShareAccountNextButton = ({
  disabled,
  onClick,
}: {
  disabled: boolean;
  onClick: () => void;
}) => (
  <Button
    className="inline-full"
    data-testid="participant-share-next"
    disabled={disabled}
    onClick={onClick}
    size="lg"
    type="button"
  >
    Next: paste invite
  </Button>
);
