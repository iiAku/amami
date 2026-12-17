import { type ImplicitAccount } from "@amami/core";

import { PublicInfoRow } from "../../PublicInfoRow";

export const ImplicitAccountInfo = ({ account }: { account: ImplicitAccount }) => {
  const derivationRows =
    account.type === "mnemonic" || account.type === "ledger"
      ? [
          ...(account.derivationPathTemplate
            ? [
                {
                  label: "Template",
                  value: account.derivationPathTemplate,
                  copyLabel: "Copy derivation template",
                },
              ]
            : []),
          ...(account.derivationPath
            ? [
                {
                  label: "Path",
                  value: account.derivationPath,
                  copyLabel: "Copy derivation path",
                },
              ]
            : []),
        ]
      : [];

  return (
    <>
      {derivationRows.map(({ label, value, copyLabel }) => (
        <PublicInfoRow
          copyLabel={copyLabel}
          key={label}
          label={label}
          value={value}
        />
      ))}
      <PublicInfoRow label="Type (Curve)" value={account.curve} />
      <PublicInfoRow
        copyLabel="Copy public key"
        label="Public key"
        testId="account-public-key"
        value={account.pk}
      />
      {account.type === "secret_key" && account.curve === "bls" && (
        <PublicInfoRow
          copyLabel="Copy proof of possession"
          label="Proof of possession"
          testId="account-proof"
          value={account.proof}
        />
      )}
    </>
  );
};
