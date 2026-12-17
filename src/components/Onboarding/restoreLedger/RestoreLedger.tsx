import { withTimeout } from "@amami/core";
import { useAsyncActionHandler, useRestoreLedger } from "@amami/state";
import {
  assertPkhMatchesCurve,
  assertPublicKeyMatchesPkh,
  getLedgerPublicKeyPair,
  makeDerivationPath,
  parseImplicitPkh,
} from "@amami/tezos";
import { Button, List } from "@amami/components";

import { USBIcon } from "../../../assets/icons";
import { useToast } from "../../../hooks/useToast";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type RestoreLedgerStep } from "../OnboardingStep";

const LEDGER_TIMEOUT = 60 * 1000; // 1 minute

export const RestoreLedger = ({
  closeModal,
  account,
}: {
  closeModal: () => void;
  account: RestoreLedgerStep["account"];
}) => {
  const restoreLedger = useRestoreLedger();
  const toast = useToast();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();

  const noticeItems = [
    {
      content: "Plug your Ledger into your computer using a USB cable.",
    },
    {
      content: "Unlock your Ledger.",
    },
    {
      content: "Make sure your Ledger has the latest firmware version.",
    },
    {
      content: "Install and open the Tezos Wallet app on your Ledger.",
    },
    {
      content: "Click the button below and confirm the action on your Ledger.",
    },
  ];

  const connectLedger = () =>
    handleAsyncAction(
      () =>
        withTimeout(async () => {
          const toastId = toast({
            description: "Please open the Tezos app on your Ledger and approve the operation",
            status: "info",
          });

          const derivationPath = account.derivationPathTemplate
            ? makeDerivationPath(account.derivationPathTemplate, 0)
            : account.derivationPath!;
          const curve = account.curve;
          const { pk, pkh } = await getLedgerPublicKeyPair(derivationPath, curve);
          assertPkhMatchesCurve(pkh, curve);
          assertPublicKeyMatchesPkh(pk, pkh);
          restoreLedger({
            type: "ledger",
            derivationPath,
            pk,
            address: parseImplicitPkh(pkh),
            curve,
            label: account.label,
            derivationPathTemplate: account.derivationPathTemplate,
          });
          toast.close(toastId);
          toast({
            description: "Account successfully created!",
            status: "success",
          });
          closeModal();
        }, LEDGER_TIMEOUT),
      (error: { name: string; message: any }) => {
        if (error.name === "PublicKeyRetrievalError") {
          return {
            description: "Request rejected. Please unlock your Ledger and open the Tezos app",
          };
        } else if (error.name === "InvalidStateError") {
          return {
            description: "Request pending. Check your ledger...",
          };
        }

        return {
          description: `Ledger error. ${error.message || error.name}`,
        };
      }
    );

  return (
    <ModalContentWrapper
      icon={<USBIcon />}
      subtitle="Complete the steps to connect."
      title="Connect Ledger"
    >
      <div className="flex flex-col gap-6 overflow-y-auto">
        <List.Root className="gap-4">
          {noticeItems.map((item, index) => (
            <List.Item key={index}>{item.content}</List.Item>
          ))}
        </List.Root>
        <Button className="inline-full" loading={isLoading} onClick={connectLedger} size="lg">
          Export Public Key
        </Button>
      </div>
    </ModalContentWrapper>
  );
};
