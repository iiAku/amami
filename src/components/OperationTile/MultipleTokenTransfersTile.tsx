import { type Token } from "@amami/core";
import { type TokenTransferOperation, type TransactionOperation } from "@amami/tzkt";
import { Button } from "@amami/components";
import { useState } from "react";

import { Fee } from "./Fee";
import { OperationStatus } from "./OperationStatus";
import { OperationTypeWrapper } from "./OperationTypeWrapper";
import { Timestamp } from "./Timestamp";
import { TokenTransferLine } from "./TokenTransferLine";
import { TzktLink } from "./TzktLink";

const INITIAL_VISIBLE_TRANSFERS = 3;

export type ParsedTokenTransfer = {
  token: Token;
  tokenTransfer: TokenTransferOperation;
};

export const MultipleTokenTransfersTile = ({
  operation,
  transfers,
}: {
  operation: TransactionOperation;
  transfers: ParsedTokenTransfer[];
}) => {
  const [expanded, setExpanded] = useState(false);
  const visibleTransfers = expanded ? transfers : transfers.slice(0, INITIAL_VISIBLE_TRANSFERS);
  const hiddenCount = transfers.length - visibleTransfers.length;

  return (
    <div
      className="flex flex-col gap-2.5 inline-full"
      data-testid="operation-tile-token-transfer"
    >
      <div className="flex items-center justify-between gap-3 min-inline-0">
        <div className="flex items-center gap-2.5 min-inline-0">
          <TzktLink data-testid="token-transfers-title" transactionId={operation.id}>
            <p className="text-base font-medium">{transfers.length} Token Transfers</p>
          </TzktLink>
          <Fee operation={operation} />
        </div>
        <Timestamp timestamp={operation.timestamp} />
      </div>
      <ul aria-label="Token transfers" className="flex flex-col gap-2.5">
        {visibleTransfers.map(({ token, tokenTransfer }) => (
          <li key={tokenTransfer.id}>
            <TokenTransferLine token={token} tokenTransfer={tokenTransfer} />
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3">
        <div>
          {(hiddenCount > 0 || expanded) && (
            <Button
              aria-expanded={expanded}
              className="text-sm"
              onClick={() => setExpanded(value => !value)}
              variant="specialCTA"
            >
              {expanded ? "Show less" : `+${hiddenCount} more`}
            </Button>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <OperationTypeWrapper>Token Transfer</OperationTypeWrapper>
          <OperationStatus level={operation.level} status={operation.status} />
        </div>
      </div>
    </div>
  );
};
