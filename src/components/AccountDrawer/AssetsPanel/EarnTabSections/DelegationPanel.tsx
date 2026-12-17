import { Button, useDynamicModalActions } from "@amami/components";
import { type Account } from "@amami/core";
import { useAccountDelegate, useSelectedNetwork } from "@amami/state";

import { BakerRow } from "./BakerRow";
import { ExternalLinkIcon, PenIcon } from "../../../../assets/icons";
import { DetailRow } from "../../../DetailRow";
import { ExternalLink } from "../../../ExternalLink";
import { RoundStatusDot } from "../../../RoundStatusDot";
import { NoticeModal as DelegateNoticeModal } from "../../../SendFlow/Delegation/NoticeModal";
import { useNativeMultisigRevealGuard } from "../../../SendFlow/Multisig/useNativeMultisigRevealGuard";
import { FormPage as UndelegationFormPage } from "../../../SendFlow/Undelegation/FormPage";

/**
 * Delegation panel of the Earn tab: status, current baker and the actions to
 * delegate, change the baker or undelegate.
 */
export const DelegationPanel = ({ account }: { account: Account }) => {
  const { openWith } = useDynamicModalActions();
  const { run: runNativeMultisigAction } = useNativeMultisigRevealGuard();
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
              variant="secondary"
            >
              End Delegation
            </Button>
            <Button
              className="flex-1"
              data-testid="change-delegation-button"
              onClick={() =>
                void runNativeMultisigAction(account, () =>
                  openWith(<DelegateNoticeModal account={account} />)
                )
              }
            >
              <p className="inline text-sm">Change Baker</p>
              <PenIcon className="stroke-inherit block-3.5 inline-3.5" />
            </Button>
          </>
        ) : (
          <Button
            className="flex-1"
            onClick={() =>
              void runNativeMultisigAction(account, () =>
                openWith(<DelegateNoticeModal account={account} />)
              )
            }
          >
            Delegate
          </Button>
        )}
      </div>
    </div>
  );
};
