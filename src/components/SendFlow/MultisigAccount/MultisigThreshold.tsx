export const MultisigThreshold = ({
  threshold,
  signersAmount,
  label = "No. of approvals:",
  testId = "threshold",
}: {
  threshold: number;
  signersAmount: number;
  label?: string;
  testId?: string;
}) => (
  <div className="flex items-center gap-2" data-testid={testId}>
    <span className="font-mono text-xs font-medium text-gray-400">{label}</span>
    <span className="text-xs text-gray-450">{`${threshold} out of ${signersAmount}`}</span>
  </div>
);
