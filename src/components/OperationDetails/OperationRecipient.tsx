import { type Operation } from "@amami/core";
import { useAccountDelegate } from "@amami/state";

import { AddressPill } from "../AddressPill/AddressPill";
import { ArrowDownIcon } from "../../assets/icons";

export const OperationRecipient = ({
  operation,
  pkhDisplayLength,
}: {
  operation: Operation;
  pkhDisplayLength?: number;
}) => {
  let address;
  const senderPkh = "sender" in operation ? operation.sender.pkh : "";
  const delegate = useAccountDelegate(senderPkh);

  switch (operation.type) {
    case "undelegation":
    case "contract_origination":
      address = undefined;
      break;
    case "stake":
      address = delegate;
      break;
    case "unstake":
    case "finalize_unstake":
      address = operation.sender;
      break;
    case "tez":
    case "fa1.2":
    case "fa2":
    case "delegation":
      address = operation.recipient;
      break;

    case "contract_call":
      address = operation.contract; // TODO: consider using recipient for the contract_call instead of contract
      break;
  }
  if (!address) {
    return (
      <p className="text-gray-500" data-testid="recipient">
        N/A
      </p>
    );
  }
  return (
    <>
      <ArrowDownIcon
        aria-hidden="true"
        className="me-1.5 shrink-0 -rotate-90 text-gray-450 block-4 inline-4"
      />
      <AddressPill
        address={address}
        data-testid="recipient"
        pkhDisplayLength={pkhDisplayLength}
      />
    </>
  );
};
