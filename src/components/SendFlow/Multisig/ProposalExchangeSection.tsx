import { Button, Textarea } from "@amami/components";

export const ProposalExchangeSection = ({
  importValue,
  isLoading,
  onCopyRequest,
  onImport,
  onImportValueChange,
}: {
  importValue: string;
  isLoading: boolean;
  onCopyRequest: () => void;
  onImport: () => void;
  onImportValueChange: (value: string) => void;
}) => (
  <div className="mbs-5">
    <p className="mbe-2 text-sm font-semibold">Exchange signatures</p>
    <Button
      className="mbs-2 inline-full"
      disabled={isLoading}
      onClick={onCopyRequest}
      size="lg"
      type="button"
      variant="tertiary"
    >
      Copy signing request
    </Button>
    <div className="mbs-4">
      <Textarea
        aria-label="Import signature share"
        className="font-mono text-xs min-block-24"
        data-testid="import-signature-share"
        onChange={event => onImportValueChange(event.target.value)}
        placeholder='{"participant":"tz4...","signature":"BLsig..."}'
        value={importValue}
      />
      <Button
        className="mbs-2 inline-full"
        disabled={!importValue.trim()}
        loading={isLoading}
        onClick={onImport}
        size="lg"
        type="button"
        variant="tertiary"
      >
        Add signature share
      </Button>
    </div>
  </div>
);
