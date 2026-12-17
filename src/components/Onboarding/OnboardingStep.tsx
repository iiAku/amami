import { type SecretKeyAccount } from "@amami/core";
import { type EncryptedData } from "@amami/crypto";

export type OnboardingStep =
  | EulaStep
  | ConnectOrCreateStep
  | NoticeStep
  | ConnectOptionsStep
  | ShowSeedphraseStep
  | RestoreSeedphraseStep
  | RestoreSecretKeyStep
  | VerifySeedphraseStep
  | NameAccountStep
  | DerivationPathStep
  | RestoreLedgerStep
  | RestoreBackupStep
  | MasterPasswordStep
  | ShowTz4BackupStep
  | FakeAccountStep;

type EulaStep = { type: "eula" };
type ConnectOrCreateStep = { type: "connectOrCreate" };
type NoticeStep = { type: "notice" };
type ConnectOptionsStep = { type: "connectOptions" };
export type ShowSeedphraseStep = {
  type: "showSeedphrase";
  account: {
    type: "mnemonic";
    mnemonic: string;
  };
};
type RestoreSeedphraseStep = { type: "restoreMnemonic" };
type RestoreSecretKeyStep = { type: "restoreSecretKey" };
export type VerifySeedphraseStep = {
  type: "verifySeedphrase";
  account: {
    type: "mnemonic";
    mnemonic: string;
  };
};
export type NameAccountStep = {
  type: "nameAccount";
  account:
  | { type: "mnemonic"; mnemonic: string }
  | { type: "ledger" }
  | { type: "secret_key"; secretKey: string }
  | { type: "generated_tz4" };
};
export type DerivationPathStep = {
  type: "derivationPath";
  account:
  { type: "mnemonic"; mnemonic: string; label: string } | { type: "ledger"; label: string };
};
export type RestoreLedgerStep = {
  type: "restoreLedger";
  account: {
    type: "ledger";
    label: string;
    derivationPathTemplate?: string;
    derivationPath?: string;
  };
};
type RestoreBackupStep = {
  type: "restoreBackup";
};
export type MasterPasswordStep = {
  type: "masterPassword";
  account:
  | {
    type: "mnemonic";
    mnemonic: string;
    label: string;
    derivationPathTemplate: string;
  }
  | { type: "secret_key"; secretKey: string; label: string }
  | { type: "generated_tz4"; label: string };
};
export type ShowTz4BackupStep = {
  type: "showTz4Backup";
  secretKey: string;
  account: SecretKeyAccount;
  encryptedSecretKey: EncryptedData;
};
type FakeAccountStep = { type: "fakeAccount" };
