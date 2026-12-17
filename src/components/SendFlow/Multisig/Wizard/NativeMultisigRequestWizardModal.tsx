import { type NativeMultisigAccount } from "@amami/core";
import { type RawPkh } from "@amami/tezos";

import { CoordinatorRequestWizard } from "./CoordinatorRequestWizard";
import { ParticipantRequestWizard } from "./ParticipantRequestWizard";

export type NativeMultisigRequestWizardProps =
  | { role: "coordinator"; account: NativeMultisigAccount; proposalId: string }
  | { role: "participant"; preferredPkh?: RawPkh };

export const NativeMultisigRequestWizardModal = (
  props: NativeMultisigRequestWizardProps
) =>
  props.role === "coordinator" ? (
    <CoordinatorRequestWizard account={props.account} proposalId={props.proposalId} />
  ) : (
    <ParticipantRequestWizard preferredPkh={props.preferredPkh} />
  );
