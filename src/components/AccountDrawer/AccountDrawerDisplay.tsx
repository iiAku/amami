import { useDynamicModalActions } from "@amami/components";
import {
  type Account,
  type FA12TokenBalance,
  type FA2TokenBalance,
  type NFTBalance,
  isNativeMultisigAccount,
} from "@amami/core";
import {
  useAccountBalance,
  useImplicitAccounts,
  useIsAssetsInitialized,
  useSelectedNetwork,
  useShowDollarAmounts,
  useTezToDollar,
} from "@amami/state";
import { mutezToTez } from "@amami/tezos";

import { type ReactElement, useEffect, useMemo } from "react";

import { AssetsPanel, type AssetsPanelTab } from "./AssetsPanel/AssetsPanel";
import { MultisigApprovers } from "./MultisigApprovers";
import { RenameRemoveMenuSwitch } from "./RenameRemoveMenuSwitch";
import {
  BakerIcon,
  IncomingArrow,
  KeyIcon,
  OutgoingArrow,
  PlusIcon,
} from "../../assets/icons";
import { AccountTileIcon } from "../AccountTile/AccountTileIcon";
import { useOpenBuyTez } from "../BuyTez/useOpenBuyTez";
import { CloseDrawerButton } from "../CloseDrawerButton";
import { CopyableAddress } from "../CopyableText";
import { NoticeModal as DelegateNoticeModal } from "../SendFlow/Delegation/NoticeModal";
import { NativeMultisigRequestWizardModal } from "../SendFlow/Multisig/Wizard/NativeMultisigRequestWizardModal";
import {
  NATIVE_MULTISIG_SIGN_REQUEST_HINT,
  getLocalNativeMultisigSigners,
} from "../SendFlow/Multisig/Wizard/nativeMultisigSigners";
import {
  NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT,
  useNativeMultisigNeedsProof,
  useNativeMultisigRevealGuard,
} from "../SendFlow/Multisig/useNativeMultisigRevealGuard";
import { TezRecapDisplay } from "../TezRecapDisplay";
import {
  readCachedAccountAmounts,
  writeCachedAccountAmounts,
} from "../../utils/cached-account-amounts";

type Props = {
  onSend: () => void;
  onReceive?: () => void;
  onCloseDrawer?: () => void;
  tokens?: Array<FA12TokenBalance | FA2TokenBalance>;
  nfts?: NFTBalance[];
  account: Account;
  initialAssetsTab?: AssetsPanelTab;
};

const ActionButton = ({
  icon,
  label,
  onClick,
  disabled = false,
  hint,
  testId = "account-drawer-cta-button",
}: {
  label: string;
  icon: ReactElement;
  onClick: () => void;
  disabled?: boolean;
  hint?: string;
  testId?: string;
}) => (
  <button
    className="
      group flex flex-1 items-center justify-center gap-2 rounded-lg px-1 py-2
      text-gray-300 transition-colors min-inline-0
      hover:text-green
      focus-visible:outline-2 focus-visible:outline-offset-2
      focus-visible:outline-green
      disabled:pointer-events-none disabled:opacity-50
    "
    data-testid={testId}
    disabled={disabled}
    onClick={onClick}
    title={disabled ? hint : undefined}
    type="button"
  >
    <span className="
      shrink-0 text-gray-400 transition-colors
      group-hover:text-green
    ">
      {icon}
    </span>
    <span className="text-xs font-medium">{label}</span>
  </button>
);

export const AccountDrawerDisplay = ({
  onSend,
  onReceive = () => { },
  onCloseDrawer,
  tokens,
  nfts,
  account,
  initialAssetsTab,
}: Props) => {
  const isMultisig = account.type === "multisig";
  const isNativeMultisig = isNativeMultisigAccount(account);
  const implicitAccounts = useImplicitAccounts();
  const localNativeMultisigSigner = getLocalNativeMultisigSigners(
    account,
    implicitAccounts
  ).at(0);
  const nativeNeedsProof = useNativeMultisigNeedsProof(account);
  const { openWith } = useDynamicModalActions();
  const { run: runNativeMultisigAction } = useNativeMultisigRevealGuard();
  const openBuyTez = useOpenBuyTez();
  const pkh = account.address.pkh;
  const balance = useAccountBalance(pkh);
  const isInitialized = useIsAssetsInitialized();
  const network = useSelectedNetwork();
  const tezToDollar = useTezToDollar();
  const showDollarAmounts = useShowDollarAmounts();

  const cached = useMemo(
    () => readCachedAccountAmounts(network.name, pkh),
    [network.name, pkh]
  );

  // While the assets load, show the last known balance; once loaded, an
  // unrevealed or empty account shows 0 instead of hiding the balance.
  const displayBalance =
    balance ?? (isInitialized ? 0 : cached.balance !== undefined ? Number(cached.balance) : undefined);
  const dollarBalance =
    displayBalance === undefined ? undefined : tezToDollar(mutezToTez(displayBalance).toFixed());

  useEffect(() => {
    if (isInitialized && balance !== undefined) {
      writeCachedAccountAmounts(network.name, pkh, { balance: balance.toString() });
    }
  }, [balance, isInitialized, network.name, pkh]);

  return (
    <div
      className="z-2 flex flex-col pe-7.5 block-full"
      data-testid={`account-card-${account.address.pkh}`}
    >
      <div
        className="flex items-stretch gap-3 inline-full"
        data-testid="account-drawer-header"
      >
        <div
          className="relative shrink-0 inline-18 min-block-18"
          data-testid="account-drawer-avatar"
        >
          <AccountTileIcon account={account} size="xl" stretch />
        </div>
        <div
          className="flex flex-1 flex-col justify-center gap-y-1 min-inline-0"
          data-testid="account-drawer-header-info"
        >
          <div className="flex items-center gap-2">
            <h2 className="flex-1 truncate text-base font-semibold min-inline-0">
              {account.label}
            </h2>
            <RenameRemoveMenuSwitch account={account} onCloseDrawer={onCloseDrawer} />
            {onCloseDrawer && <CloseDrawerButton onClose={onCloseDrawer} />}
          </div>
          <div className="min-inline-0">
            <CopyableAddress
              copyIconSize={16}
              formatAddress={false}
              pkh={account.address.pkh}
              textClassName="font-mono"
              truncateLength={21}
            />
          </div>
          {displayBalance !== undefined && (
            <div className="flex items-baseline gap-2 min-inline-0">
              <TezRecapDisplay
                balance={displayBalance}
                compact
                dollarBalance={showDollarAmounts ? dollarBalance : undefined}
              />
            </div>
          )}
        </div>
      </div>

      <div className="mbs-6 flex items-center gap-1 inline-full">
        <ActionButton
          disabled={nativeNeedsProof}
          hint={NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT}
          icon={<OutgoingArrow className="block-5 inline-5" stroke="currentColor" />}
          label="Send"
          onClick={() => void runNativeMultisigAction(account, onSend)}
        />
        <ActionButton
          icon={<IncomingArrow className="block-5 inline-5" stroke="currentColor" />}
          label="Receive"
          onClick={onReceive}
        />
        {!isMultisig && (
          <ActionButton
            icon={<PlusIcon className="block-5 inline-5" stroke="currentColor" />}
            label="Buy Tez"
            onClick={openBuyTez}
          />
        )}
        <ActionButton
          disabled={nativeNeedsProof}
          hint={NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT}
          icon={<BakerIcon className="block-5 inline-5" stroke="currentColor" />}
          label="Delegate"
          onClick={() =>
            void runNativeMultisigAction(account, () =>
              openWith(<DelegateNoticeModal account={account} />)
            )
          }
        />
        {isNativeMultisig && (
          <ActionButton
            disabled={!localNativeMultisigSigner}
            hint={NATIVE_MULTISIG_SIGN_REQUEST_HINT}
            icon={<KeyIcon className="block-5 inline-5" stroke="currentColor" />}
            label="Sign request"
            onClick={() => {
              if (localNativeMultisigSigner) {
                void openWith(
                  <NativeMultisigRequestWizardModal
                    preferredPkh={localNativeMultisigSigner.address.pkh}
                    role="participant"
                  />,
                  { size: "lg" }
                );
              }
            }}
            testId="account-drawer-sign-request-button"
          />
        )}
      </div>
      {isNativeMultisig && !localNativeMultisigSigner && (
        <p
          className="mbs-2 text-xs text-gray-450"
          data-testid="native-multisig-sign-request-hint"
        >
          {NATIVE_MULTISIG_SIGN_REQUEST_HINT}
        </p>
      )}
      {nativeNeedsProof && (
        <p
          className="mbs-2 text-xs text-orange-light"
          data-testid="native-multisig-setup-blocked-hint"
        >
          {NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT}
        </p>
      )}
      {isMultisig && (
        <MultisigApprovers signers={account.signers} threshold={account.threshold} />
      )}
      <AssetsPanel account={account} initialTab={initialAssetsTab} nfts={nfts} tokens={tokens} />
    </div>
  );
};
