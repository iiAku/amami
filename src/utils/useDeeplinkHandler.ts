import { InvalidPairingRequestError, useAddPeer } from "@amami/state";
import { useEffect, useEffectEvent } from "react";

import { useToast } from "../hooks/useToast";

export const useDeeplinkHandler = () => {
  const toast = useToast();
  const addPeer = useAddPeer();

  const connect = async (payload: string) => {
    try {
      const peer = await addPeer(payload);
      toast({
        description: `Approve the permission request from ${peer.name} to finish connecting.`,
        status: "success",
        title: "Pairing request accepted",
      });
    } catch (error) {
      if (error instanceof InvalidPairingRequestError) {
        toast({
          description:
            "Open the dApp and choose octez.connect (or Beacon) to get a new pairing request.",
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
  };

  const handleDeepLink = useEffectEvent((_: any, _url: string) => {
    // on Windows we have /// instead of // like on other platforms
    const url = _url.replace(":///", "://");

    if (url.startsWith("amami://?type=tzip10&data=")) {
      // Deeplink handler for beacon
      const params: URLSearchParams = new URL(url).searchParams;
      const payload = params.get("data");
      if (payload) {
        void connect(payload);
      } else {
        toast({
          description: "The dApp link didn't include a pairing request.",
          status: "error",
          title: "Invalid deeplink",
        });
      }
    } else {
      toast({
        description: "This link can't be opened by Amami.",
        status: "error",
        title: "Unsupported link",
      });
    }
  });

  useEffect(() => {
    const internalWindows = window as any;
    if (internalWindows && internalWindows.electronAPI) {
      internalWindows.electronAPI.onDeeplink(handleDeepLink);
    }

    return () => {
      // TODO cleanup deeplink listener
    };
  }, []);
};
