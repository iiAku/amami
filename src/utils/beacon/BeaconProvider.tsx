import { WalletClient } from "@amami/state";
import { type PropsWithChildren, useEffect, useEffectEvent } from "react";

import { useToast } from "../../hooks/useToast";
import { useHandleBeaconMessage } from "./useHandleBeaconMessage";

export const BeaconProvider = ({ children }: PropsWithChildren) => {
  const toast = useToast();

  const handleBeaconMessage = useHandleBeaconMessage();
  const onBeaconMessage = useEffectEvent(handleBeaconMessage);
  const onBeaconError = useEffectEvent((error: any) => {
    toast({
      status: "error",
      description: `Failed to connect to octez.connect: ${error.message}`,
    });
  });

  useEffect(() => {
    WalletClient.init()
      .then(() => WalletClient.connect(onBeaconMessage))
      .catch(onBeaconError);
  }, []);

  return children;
};
