import { Button } from "@amami/components";
import { useEffect, useState } from "react";

import { FlipForwardEnergy } from "../assets/icons";
import { UpdateOverlay } from "./UpdateOverlay";
import { getElectronAPI } from "../utils/electron-api";

/**
 * Button component to allow users see and download app update when available.
 */
export const UpdateAppButton = () => {
  const [isAppUpdateAvailable, setIsAppUpdateAvailable] = useState(false);
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);

  // Listen to event from electron on having update available.
  useEffect(() => {
    const electronAPI = getElectronAPI();
    electronAPI?.onAppUpdateDownloaded(() => setIsAppUpdateAvailable(true));
  }, []);

  if (!isAppUpdateAvailable) {
    return null;
  }

  return (
    <div className="mbs-6 mbe-1.5">
      <Button
        className="
          justify-start rounded-md bg-green px-2 py-1.75 text-black block-8
          inline-full
          hover:bg-green-light
          motion-safe:animate-pulse
        "
        onClick={() => setIsOverlayOpen(true)}
        variant="unstyled"
      >
        <FlipForwardEnergy />
        <p className="ms-1 text-sm">Update Amami</p>
      </Button>
      <UpdateOverlay onClose={() => setIsOverlayOpen(false)} open={isOverlayOpen} />
    </div>
  );
};
