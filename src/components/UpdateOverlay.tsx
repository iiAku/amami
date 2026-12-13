import { Button, Dialog, Portal, Spinner } from "@amami/components";
import { useCallback, useEffect, useState } from "react";

import { IS_DEV } from "../env";
import { getElectronAPI } from "../utils/electron-api";

// Safety net: if the app does not quit to install the update, tell the user.
// In development the updater is simulated, so it resolves faster.
const INSTALL_TIMEOUT_MS = IS_DEV ? 3000 : 20000;

type UpdateState = "confirm" | "installing" | "error";

/**
 * Blocking update screen: confirms the update, shows the installing state and
 * only offers an exit when the update has failed.
 */
export const UpdateOverlay = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const [state, setState] = useState<UpdateState>("confirm");
  const [errorMessage, setErrorMessage] = useState("");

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

  // Surface updater failures from the main process while the overlay is open.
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
      className="max-block-none! max-inline-none!"
      closeOnEscape={false}
      closeOnInteractOutside={false}
      open={open}
      placement="center"
    >
      <Portal>
        <Dialog.Positioner>
          <Dialog.Content className="
            flex flex-col items-center justify-center gap-4 rounded-none!
            border-0! p-0! max-block-none! max-inline-none!
          ">
            {state === "confirm" && (
              <>
                <h2 className="text-2xl font-semibold">Update Amami</h2>
                <p className="max-inline-100 text-center text-sm text-gray-400">
                  Amami will close and restart to finish the update.
                </p>
                <Button className="mbs-2" onClick={install} size="lg">
                  Update now
                </Button>
              </>
            )}

            {state === "installing" && (
              <>
                <Spinner className="text-green block-8 inline-8" />
                <h2 className="text-2xl font-semibold">Updating Amami…</h2>
                <p className="text-sm text-gray-400">Please wait. This can take a moment.</p>
              </>
            )}

            {state === "error" && (
              <>
                <h2 className="text-2xl font-semibold">Update failed</h2>
                <p className="max-inline-100 text-center text-sm text-gray-400">
                  {errorMessage}
                </p>
                <div className="flex gap-3">
                  <Button onClick={onClose} size="lg" variant="secondary">
                    Close
                  </Button>
                  <Button onClick={install} size="lg">
                    Try again
                  </Button>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
};
