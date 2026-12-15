import { fromRawToken } from "@amami/core";
import { useTokenTransfers } from "@amami/state";
import { type TzktCombinedOperation } from "@amami/tzkt";
import { compact } from "@amami/utils";
import { useMemo } from "react";

import { ContractCallTile } from "./ContractCallTile";
import { DelegationTile } from "./DelegationTile";
import { FinalizeUnstakeTile } from "./FinalizeUnstakeTile";
import { MultipleTokenTransfersTile } from "./MultipleTokenTransfersTile";
import { OriginationTile } from "./OriginationTile";
import { StakeTile } from "./StakeTile";
import { TokenTransferTile } from "./TokenTransferTile";
import { TransactionTile } from "./TransactionTile";
import { UnstakeTile } from "./UnstakeTile";

export const OperationTile = ({ operation }: { operation: TzktCombinedOperation }) => {
  const tokenTransfers = useTokenTransfers(operation.id);
  const transfers = useMemo(
    () =>
      compact(
        tokenTransfers.map(tokenTransfer => {
          const token = fromRawToken(tokenTransfer.token);
          return token ? { token, tokenTransfer } : null;
        })
      ),
    [tokenTransfers]
  );

  switch (operation.type) {
    case "token_transfer": {
      const token = fromRawToken(operation.token);
      if (token) {
        return <TokenTransferTile token={token} tokenTransfer={operation} />;
      }
      console.warn(`Could not parse token transfer ${operation.id}`);
      return null;
    }
    case "transaction": {
      const isContractCall = !!operation.parameter;

      if (transfers.length === 1) {
        const [{ token, tokenTransfer }] = transfers;
        return (
          <TokenTransferTile operation={operation} token={token} tokenTransfer={tokenTransfer} />
        );
      } else if (transfers.length > 1) {
        return <MultipleTokenTransfersTile operation={operation} transfers={transfers} />;
      } else if (tokenTransfers.length > 0) {
        // If we can't parse the token we fallback to
        // the transaction tile because it is a transaction by nature
        return <TransactionTile operation={operation} />;
      } else if (isContractCall) {
        return <ContractCallTile operation={operation} />;
      } else {
        return <TransactionTile operation={operation} />;
      }
    }
    case "delegation":
      return <DelegationTile operation={operation} />;

    case "origination":
      return <OriginationTile operation={operation} />;

    case "stake":
      return <StakeTile operation={operation} />;

    case "unstake":
      return <UnstakeTile operation={operation} />;

    case "finalize":
      return <FinalizeUnstakeTile operation={operation} />;
  }
};
