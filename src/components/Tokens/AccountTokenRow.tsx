import { cn } from "@amami/components";
import {
  type FA12TokenBalance,
  type FA2TokenBalance,
  tokenPrettyAmount,
} from "@amami/core";
import { parseContractPkh } from "@amami/tezos";

import { TokenNameWithIcon } from "./TokenNameWithIcon";
import { TokenIcon } from "../../assets/icons";
import { AddressPill } from "../AddressPill/AddressPill";
import { SendButton } from "../SendButton";

export const AccountTokenRow = ({
  hasAccountHeader,
  isFirst,
  isLast,
  onSend,
  sendDisabled = false,
  sendDisabledHint,
  token,
}: {
  hasAccountHeader: boolean;
  isFirst: boolean;
  isLast: boolean;
  onSend: () => void;
  sendDisabled?: boolean;
  sendDisabledHint?: string;
  token: FA12TokenBalance | FA2TokenBalance;
}) => (
  <div
    className={cn(
      `
        grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,0.8fr)_auto]
        items-center gap-4 border-be pbe-4
        @max-3xl:grid-cols-[minmax(0,1fr)_auto] @max-3xl:gap-x-3
        @max-3xl:gap-y-2
      `,
      isFirst && !hasAccountHeader ? "pbs-0" : "pbs-4",
      isLast ? "border-transparent" : "border-gray-700"
    )}
    data-testid="token-tile"
    role="listitem"
  >
    <div className="
      flex items-center min-inline-0
      @max-3xl:col-start-1 @max-3xl:row-start-1
    ">
      <TokenIcon
        className="inline-block shrink-0 inline-9.5"
        contract={token.contract}
      />
      <h2 className="ms-4 flex-1 text-sm font-semibold min-inline-0">
        <TokenNameWithIcon data-testid="token-name" token={token} />
      </h2>
    </div>
    <div className="
      overflow-hidden min-inline-0
      @max-3xl:col-start-1 @max-3xl:row-start-2
    ">
      <AddressPill address={parseContractPkh(token.contract)} className="
        inline-full
      " pkhDisplayLength={17} />
    </div>
    <h2
      className="
        text-end font-mono text-sm font-semibold min-inline-0
        @max-3xl:col-start-2 @max-3xl:row-start-1
      "
      data-testid="token-balance"
    >
      {tokenPrettyAmount(token.balance, token, { showSymbol: false })}
    </h2>
    <div className="
      flex justify-end
      @max-3xl:col-start-2 @max-3xl:row-start-2
    ">
      <SendButton
        className="min-inline-0!"
        disabled={sendDisabled}
        onClick={onSend}
        title={sendDisabled ? sendDisabledHint : undefined}
      />
    </div>
  </div>
);
