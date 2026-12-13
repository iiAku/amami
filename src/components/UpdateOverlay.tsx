import { Button, Dialog, Portal, Spinner } from "@amami/components";
import { useCallback, useEffect, useState } from "react";

import packageInfo from "../../package.json";
import { FlipForwardEnergy, WarningIcon } from "../assets/icons";
import { IS_DEV } from "../env";
import { getElectronAPI } from "../utils/electron-api";

// Safety net: if the app does not quit to install the update, tell the user.
// In development the updater is simulated, so it resolves faster.
const INSTALL_TIMEOUT_MS = IS_DEV ? 3000 : 20000;

type UpdateState = "confirm" | "installing" | "error";

const IconShell = ({ children }: { children: React.ReactNode }) => (
  <div className="
    flex shrink-0 items-center justify-center rounded-lg bg-gray-800 block-11
    inline-11
  ">
    {children}
  </div>
);

/**
 * Blocking update dialog: confirms the update, shows the installing state and
 * only offers an exit when the update has failed.
 */
export const UpdateOverlay = ({
  open,
  onClose,
  version,
}: {
  open: boolean;
  onClose: () => void;
  version?: string;
}) => {
  const [state, setState] = useState<UpdateState>("confirm");
  const [errorMessage, setErrorMessage] = useState("");
  // In development there is no updater, so use a simulated next version.
  const displayedVersion = version ?? (IS_DEV ? "0.12.0-dev" : undefined);

  useEffect(() => {
    if (open) {
      setState("confirm");
      setErrorMessage("");
    }
  }, [open]);

  const install = useCallback(() => {
    // Never quit the app from a development session: just walk through the
    // states so the flow can be reviewed.
    if (IS_DEV) {
      setState("installing");
      return;
    }

    const electronAPI = getElectronAPI();

    if (!electronAPI) {
      setErrorMessage("Updates are not available in this environment.");
      setState("error");
      return;
    }

    setState("installing");
    electronAPI.installAppUpdateAndQuit();
  }, []);

  // Surface updater failures from the main process while the dialog is open.
  useEffect(() => {
    if (!open) {
      return;
    }

    const electronAPI = getElectronAPI();
    electronAPI?.onAppUpdateError((_event, message) => {
      setErrorMessage(message);
      setState("error");
    });
  }, [open]);

  useEffect(() => {
    if (state !== "installing") {
      return;
    }

    const timeout = setTimeout(() => {
      setErrorMessage(
        IS_DEV
          ? "Simulated in development: the updater is not available here."
          : "The update did not start. Close Amami and open it again to finish installing it."
      );
      setState("error");
    }, INSTALL_TIMEOUT_MS);

    return () => clearTimeout(timeout);
  }, [state]);

  return (
    <Dialog.Root
      closeOnEscape={false}
      closeOnInteractOutside={false}
      open={open}
      placement="center"
    >
      <Portal>
        <Dialog.Positioner>
          <Dialog.Content>
            {state === "confirm" && (
              <>
                <Dialog.Header className="flex items-start gap-3 text-start">
                  <IconShell>
                    <FlipForwardEnergy
                      className="block-5 inline-5 text-gray-450"
                      stroke="currentColor"
                    />
                  </IconShell>
                  <div className="flex-1 pe-8 min-inline-0">
                    <h2 className="font-semibold">Update Amami</h2>
                    <p className="mbs-2 text-sm/normal text-gray-400">
                      A new version is ready. Amami will close and restart to finish
                      the update.
                    </p>
                    {displayedVersion && (
                      <p className="mbs-2 font-mono text-xs text-gray-450">
                        v{packageInfo.version} → v{displayedVersion}
                      </p>
                    )}
                  </div>
                </Dialog.Header>
                <Dialog.Footer>
                  <Button className="inline-full" onClick={install} size="lg">
                    Restart & update
                  </Button>
                  <p className="mbs-2 text-center text-xs text-gray-450">
                    Amami will restart automatically.
                  </p>
                </Dialog.Footer>
              </>
            )}

            {state === "installing" && (
              <>
                <Dialog.Header className="flex items-center gap-3 text-start">
                  <IconShell>
                    <Spinner className="text-green block-5 inline-5" />
                  </IconShell>
                  <div className="flex-1 min-inline-0">
                    <h2 className="font-semibold">Updating Amami…</h2>
                    <p className="mbs-2 text-sm/normal text-gray-400">
                      Please wait. This can take a moment.
                    </p>
                  </div>
                </Dialog.Header>
                <Dialog.Body className="mbs-4">
                  <div className="
                    relative overflow-hidden rounded-full bg-gray-800
                    block-0.5 inline-full
                  ">
                    <div className="
                      h-full origin-left rounded-full bg-green inline-1/2
                      motion-safe:animate-operation-progress
                    " />
                  </div>
                </Dialog.Body>
              </>
            )}

            {state === "error" && (
              <>
                <Dialog.Header className="flex items-start gap-3 text-start">
                  <div className="
                    flex shrink-0 items-center justify-center rounded-lg
                    bg-orange/10 block-11 inline-11
                  ">
                    <WarningIcon className="block-6 inline-6" />
                  </div>
                  <div className="flex-1 pe-8 min-inline-0">
                    <h2 className="font-semibold">Update failed</h2>
                    <p className="mbs-2 text-sm/normal text-gray-400">{errorMessage}</p>
                  </div>
                </Dialog.Header>
                <Dialog.Footer className="flex gap-3">
                  <Button className="flex-1" onClick={onClose} size="lg" variant="secondary">
                    Close
                  </Button>
                  <Button className="flex-1" onClick={install} size="lg">
                    Try again
                  </Button>
                </Dialog.Footer>
              </>
            )}
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
};
