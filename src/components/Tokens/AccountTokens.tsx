import { Card, cn, useDynamicModalActions } from "@amami/components";
import {
  type Account,
  type FA12TokenBalance,
  type FA2TokenBalance,
  fullId,
} from "@amami/core";
import { useAccountTokens } from "@amami/state";

import { AccountTokenHeader } from "./AccountTokenHeader";
import { AccountTokenRow } from "./AccountTokenRow";
import { NoTokens } from "../NoItems";
import {
  NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT,
  useNativeMultisigNeedsProof,
  useNativeMultisigRevealGuard,
} from "../SendFlow/Multisig/useNativeMultisigRevealGuard";
import { FormPage as SendTokenFormPage } from "../SendFlow/Token/FormPage";

export const AccountTokens = ({
  account,
  emptyStateSize,
  showAccountHeader = true,
  tokens: tokensProp,
}: {
  account: Account;
  emptyStateSize?: "md" | "lg";
  showAccountHeader?: boolean;
  tokens?: (FA12TokenBalance | FA2TokenBalance)[];
}) => {
  const { openWith } = useDynamicModalActions();
  const { run: runNativeMultisigAction } = useNativeMultisigRevealGuard();
  const nativeNeedsProof = useNativeMultisigNeedsProof(account);
  const accountTokens = useAccountTokens(account.address.pkh);
  const tokens = tokensProp ?? accountTokens;

  if (tokens.length === 0) {
    return emptyStateSize ? <NoTokens size={emptyStateSize} /> : null;
  }

  return (
    <Card.Root
      className={cn(
        "@container relative mbe-4 animate-content-in",
        showAccountHeader ? "rounded-b-lg bg-gray-900" : `
          rounded-lg bg-transparent!
        `
      )}
      data-testid="account-tokens"
    >
      {showAccountHeader && <AccountTokenHeader account={account} />}
      <div
        aria-label="Tokens"
        className={showAccountHeader ? "px-4" : "px-0"}
        role="list"
      >
        {tokens.map((token, index) => (
          <AccountTokenRow
            hasAccountHeader={showAccountHeader}
            isFirst={index === 0}
            isLast={index === tokens.length - 1}
            key={fullId(token)}
            onSend={() =>
              void runNativeMultisigAction(account, () =>
                openWith(<SendTokenFormPage sender={account} token={token} />)
              )
            }
            sendDisabled={nativeNeedsProof}
            sendDisabledHint={NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT}
            token={token}
          />
        ))}
      </div>
      {nativeNeedsProof && (
        <p className="px-4 pbe-4 text-xs text-orange-light" data-testid="native-multisig-tokens-blocked-hint">
          {NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT}
        </p>
      )}
    </Card.Root>
  );
};
