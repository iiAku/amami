import { useDynamicModalActions } from "@amami/components";
import { useIsPasswordSet } from "@amami/state";

import { type PropsWithChildren } from "react";

import { DAppsDrawerCard } from "./DAppsDrawerCard";
import { ErrorLogsDrawerCard } from "./ErrorLogsDrawerCard";
import { HiddenAccountsDrawerCard } from "./HiddenAccountsDrawerCard";
import { NetworkSettingsDrawerCard } from "./network/NetworkSettingsDrawerCard";
import { PreferencesDrawerCard } from "./preferences/PreferencesDrawerCard";
import { DownloadIcon } from "../../assets/icons";
import { ChangePasswordForm } from "../../components/ChangePassword/ChangePasswordForm";
import { SettingsButtonRow, SettingsCardWithDrawerIcon } from "../../components/SettingsRows";
import { useOffboardingModal } from "../../components/Offboarding/useOffboardingModal";
import { useSaveBackup } from "../../utils/useSaveBackup";

export const SettingsView = () => (
  <div className="flex flex-col block-full">
    <div className="overflow-y-scroll">
      <div className="mbs-4">
        <GeneralSection />
      </div>
      <BackupSection />
      <AdvancedSection />
    </div>
  </div>
);

const GeneralSection = () => (
  <SectionContainer title="General">
    <NetworkSettingsDrawerCard />
    <PreferencesDrawerCard />
    <HiddenAccountsDrawerCard />
    <ErrorLogsDrawerCard />
  </SectionContainer>
);

const BackupSection = () => {
  const { onOpen, content } = useSaveBackup();

  return (
    <SectionContainer title="Backup">
      <SettingsButtonRow onClick={onOpen}>
        <h2 className="text-sm leading-[1.2] font-semibold">Download backup file</h2>
        <DownloadIcon className="block-4 inline-4" />
      </SettingsButtonRow>
      {content}
    </SectionContainer>
  );
};

const AdvancedSection = () => {
  const { modalElement: OffboardingModal, onOpen: onOpenOffboardingModal } = useOffboardingModal();
  const { openWith } = useDynamicModalActions();
  const isPasswordSet = useIsPasswordSet();

  return (
    <SectionContainer title="Advanced Settings">
      <DAppsDrawerCard />
      <SettingsCardWithDrawerIcon
        left="Off-board Wallet"
        isSelected={false}
        onClick={onOpenOffboardingModal}
      />
      {isPasswordSet && (
        <SettingsCardWithDrawerIcon
          left="Change Password"
          isSelected={false}
          onClick={() => openWith(<ChangePasswordForm />)}
        />
      )}
      {OffboardingModal}
    </SectionContainer>
  );
};

const SectionContainer = ({ title, children }: PropsWithChildren<{ title: string }>) => (
  <div className="mbe-6 max-inline-137.5">
    <h2 className="
      mbe-2 text-xs font-semibold tracking-[0.08em] text-gray-450 uppercase
    ">
      {title}
    </h2>
    <div className="overflow-hidden rounded-lg bg-gray-900">{children}</div>
  </div>
);
