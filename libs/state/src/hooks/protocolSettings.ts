import { useSelectedNetwork } from "./network";
import { useAppSelector } from "./useAppSelector";
import { defaultProtocolSettings } from "../slices";

export const useGetProtocolSettings = () => {
  const network = useSelectedNetwork();
  return useAppSelector(
    state => state.protocolSettings[network.name] ?? defaultProtocolSettings
  );
};
