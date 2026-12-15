import { Button } from "@amami/components";
import { InvalidPairingRequestError, useAddPeer } from "@amami/state";

import { useState } from "react";

import { useToast } from "../../hooks/useToast";

export const ConnectDAppSection = () => {
  const addPeer = useAddPeer();
  const toast = useToast();
  const [isConnecting, setIsConnecting] = useState(false);

  const connect = async () => {
    setIsConnecting(true);
    try {
      let payload: string;
      try {
        payload = await navigator.clipboard.readText();
      } catch {
        toast({
          description: "Copy the pairing request from the dApp and try again.",
          status: "error",
          title: "Couldn't read the clipboard",
        });
        return;
      }

      if (!payload.trim()) {
        toast({
          description: "Copy the pairing request from the dApp and try again.",
          status: "error",
          title: "Clipboard is empty",
        });
        return;
      }

      try {
        const peer = await addPeer(payload);
        toast({
          description: `Approve the permission request from ${peer.name} to choose your account and network.`,
          status: "success",
          title: "Pairing request accepted",
        });
      } catch (error) {
        if (error instanceof InvalidPairingRequestError) {
          toast({
            description:
              "In the dApp, choose octez.connect (or Beacon) and copy the pairing request again.",
            status: "error",
            title: "Invalid pairing request",
          });
        } else {
          toast({
            description: "Check your internet connection and try again.",
            status: "error",
            title: "Couldn't connect to the dApp",
          });
        }
      }
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div>
      <p className="mbs-2 text-sm text-gray-400">
        Connect a dApp using an octez.connect (Beacon) pairing request.
      </p>
      <ol className="
        mbs-3 mbe-5 list-decimal space-y-1 ps-5 text-sm text-gray-400
      ">
        <li>
          Open the dApp and choose <span className="text-white">octez.connect</span> (or{" "}
          <span className="text-white">Beacon</span>, depending on the dApp) as the connection
          method.
        </li>
        <li>Copy the pairing request shown by the dApp.</li>
        <li>Press the button below. Amami will read it from your clipboard.</li>
      </ol>
      <Button
        loading={isConnecting}
        loadingText="Connecting..."
        onClick={() => void connect()}
      >
        Connect with Copied Pairing Request
      </Button>
      <p className="mbs-4 text-sm text-gray-400">
        You can also connect automatically by opening a deeplink from the dApp.
      </p>
    </div>
  );
};
