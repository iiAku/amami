import { Button, useDynamicModalActions } from "@amami/components";
import { type Account } from "@amami/core";
import { useAccountDelegate, useSelectedNetwork } from "@amami/state";

import { BakerRow } from "./BakerRow";
import { ExternalLinkIcon, PenIcon } from "../../../../assets/icons";
import { DetailRow } from "../../../DetailRow";
import { ExternalLink } from "../../../ExternalLink";
import { RoundStatusDot } from "../../../RoundStatusDot";
import { NoticeModal as DelegateNoticeModal } from "../../../SendFlow/Delegation/NoticeModal";
import {
  NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT,
  useNativeMultisigNeedsProof,
  useNativeMultisigRevealGuard,
} from "../../../SendFlow/Multisig/useNativeMultisigRevealGuard";
import { FormPage as UndelegationFormPage } from "../../../SendFlow/Undelegation/FormPage";

/**
 * Delegation panel of the Earn tab: status, current baker and the actions to
 * delegate, change the baker or undelegate.
 */
export const DelegationPanel = ({ account }: { account: Account }) => {
  const { openWith } = useDynamicModalActions();
  const { run: runNativeMultisigAction } = useNativeMultisigRevealGuard();
  const nativeNeedsProof = useNativeMultisigNeedsProof(account);
  const network = useSelectedNetwork();
  const pkh = account.address.pkh;
  const delegate = useAccountDelegate(pkh);

  return (
    <div>
      <DetailRow
        data-testid="delegation-status"
        label="Status:"
        value={
          delegate ? (
            <div className="flex items-center justify-center">
              <RoundStatusDot className="bg-green-light" />
              <p className="text-sm">Active</p>
            </div>
          ) : (
            <div className="flex items-center justify-center">
              <RoundStatusDot className="bg-orange-light" />
              <p className="text-sm">Inactive</p>
            </div>
          )
        }
      />
      <BakerRow baker={delegate} className="border-transparent">
        {!delegate && (
          <ExternalLink href={`${network.tzktExplorerUrl}/bakers`}>
            <Button className="p-0" variant="CTAWithIcon">
              <p className="me-1.75 text-sm">View Bakers</p>
              <ExternalLinkIcon className="stroke-inherit block-3.5 inline-3.5" />
            </Button>
          </ExternalLink>
        )}
      </BakerRow>
      <div className="mbs-4 flex gap-2">
        {delegate ? (
          <>
            <Button
              className="flex-1"
              data-testid="end-delegation-button"
              disabled={nativeNeedsProof}
              onClick={() =>
                void runNativeMultisigAction(account, () =>
                  openWith(
                    <UndelegationFormPage
                      form={{ sender: pkh, baker: delegate.address }}
                      sender={account}
                    />
                  )
                )
              }
              title={nativeNeedsProof ? NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT : undefined}
              variant="secondary"
            >
              End Delegation
            </Button>
            <Button
              className="flex-1"
              data-testid="change-delegation-button"
              disabled={nativeNeedsProof}
              onClick={() =>
                void runNativeMultisigAction(account, () =>
                  openWith(<DelegateNoticeModal account={account} />)
                )
              }
              title={nativeNeedsProof ? NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT : undefined}
            >
              <p className="inline text-sm">Change Baker</p>
              <PenIcon className="stroke-inherit block-3.5 inline-3.5" />
            </Button>
          </>
        ) : (
          <Button
            className="flex-1"
            disabled={nativeNeedsProof}
            onClick={() =>
              void runNativeMultisigAction(account, () =>
                openWith(<DelegateNoticeModal account={account} />)
              )
            }
            title={nativeNeedsProof ? NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT : undefined}
          >
            Delegate
          </Button>
        )}
      </div>
      {nativeNeedsProof && (
        <p
          className="mbs-2 text-xs text-orange-light"
          data-testid="native-multisig-delegation-blocked-hint"
        >
          {NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT}
        </p>
      )}
    </div>
  );
};
