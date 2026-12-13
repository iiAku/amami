import { Button } from "@amami/components";
import { useEffect, useState } from "react";

import { FlipForwardEnergy } from "../assets/icons";
import { UpdateOverlay } from "./UpdateOverlay";
import { IS_DEV } from "../env";
import { getElectronAPI } from "../utils/electron-api";

/**
 * Button component to allow users see and download app update when available.
 */
export const UpdateAppButton = () => {
  // In development there is no updater, so the button is always available to
  // preview the update flow.
  const [isAppUpdateAvailable, setIsAppUpdateAvailable] = useState(IS_DEV);
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);
  const [updateVersion, setUpdateVersion] = useState<string>();

  // Listen to event from electron on having update available.
  useEffect(() => {
    const electronAPI = getElectronAPI();
    electronAPI?.onAppUpdateDownloaded(version => {
      setUpdateVersion(version);
      setIsAppUpdateAvailable(true);
    });
  }, []);

  if (!isAppUpdateAvailable) {
    return null;
  }

  return (
    <div className="mbs-6 mbe-1.5">
      <Button
        className="justify-start inline-full motion-safe:animate-pulse"
        onClick={() => setIsOverlayOpen(true)}
      >
        <FlipForwardEnergy stroke="currentColor" />
        <p className="ms-1 text-sm">Update Amami</p>
      </Button>
      <UpdateOverlay
        onClose={() => setIsOverlayOpen(false)}
        open={isOverlayOpen}
        version={updateVersion}
      />
    </div>
  );
};
