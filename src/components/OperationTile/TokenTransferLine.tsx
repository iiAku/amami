import { type Token } from "@amami/core";
import { useGetOperationDestination } from "@amami/state";
import { type TokenTransferOperation } from "@amami/tzkt";

import { InternalPrefix } from "./InternalPrefix";
import { OperationParties } from "./OperationParties";
import { TokenTransferTitle } from "./TokenTransferTitle";
import { TransactionDirectionIcon } from "./TransactionDirectionIcon";

export const TokenTransferLine = ({
  token,
  tokenTransfer,
}: {
  token: Token;
  tokenTransfer: TokenTransferOperation;
}) => {
  const operationDestination = useGetOperationDestination(
    tokenTransfer.from?.address,
    tokenTransfer.to?.address
  );

  return (
    <div
      className="flex flex-wrap items-center gap-x-2.5 gap-y-2 min-inline-0"
      data-testid="token-transfer-line"
    >
      <div className="grid shrink-0 place-items-center block-6 inline-6">
        <TransactionDirectionIcon destination={operationDestination} />
      </div>
      <InternalPrefix operation={tokenTransfer} />
      <TokenTransferTitle
        operationDestination={operationDestination}
        token={token}
        tokenTransfer={tokenTransfer}
      />
      <OperationParties from={tokenTransfer.from} to={tokenTransfer.to} />
    </div>
  );
};
