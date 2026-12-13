import { type LegacyBackupStatus } from "./utils/legacy-migration";

export { };

declare global {
  interface Window {
    electronAPI: {
      clipboardWriteText: (text: string) => void;
      clipboardClear: () => void;
      onDeeplink: (callback: (url: string) => void) => void;
      onAppUpdateDownloaded: (callback: (version?: string) => void) => void;
      onAppUpdateError: (callback: (event: unknown, message: string) => void) => void;
      installAppUpdateAndQuit: () => void;
      getLegacyBackup: () => Promise<LegacyBackupStatus>;
      retryLegacyBackup: () => Promise<LegacyBackupStatus>;
      completeLegacyMigration: () => Promise<void>;
      cleanupLegacyWalletData: () => Promise<void>;
      offboardWallet: () => Promise<void>;
    };
  }
}
