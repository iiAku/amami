import {
  type Multisig,
  getMultisigContractsCount,
  getRelevantMultisigContracts,
} from "@amami/multisig";
import {
  syncMultisigs,
  useAppDispatch,
  useImplicitAccounts,
  useSelectedNetwork,
} from "@amami/state";
import { BLOCK_TIME } from "@amami/tezos";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { useReactQueryErrorHandler } from "./useReactQueryErrorHandler";
import { useRefetchTrigger } from "./useRefetchTrigger";

export const usePollMultisigs = () => {
  const dispatch = useAppDispatch();
  const handleError = useReactQueryErrorHandler();
  const refetchTrigger = useRefetchTrigger();
  const network = useSelectedNetwork();
  const addresses = useImplicitAccounts().map(account => account.address.pkh);
  const lastScan = useRef<{ key: string; count: number; result: Multisig[] } | null>(null);

  const query = useQuery({
    queryKey: ["multisigs", network, addresses, refetchTrigger],
    queryFn: async () => {
      const scanKey = `${network.name}:${[...addresses].sort().join(",")}`;
      const count = await getMultisigContractsCount(network);

      // Multisig signers and threshold are immutable, so an unchanged count means
      // there are no new relevant contracts and the full scan can be skipped.
      if (lastScan.current?.key === scanKey && lastScan.current.count === count) {
        return lastScan.current.result;
      }

      const result = await getRelevantMultisigContracts(new Set(addresses), network, count);
      lastScan.current = { key: scanKey, count, result };
      return result;
    },
    retry: false, // retries are handled by the underlying functions
    refetchInterval: BLOCK_TIME,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });

  const multisigs = query.data;

  useEffect(() => {
    multisigs && dispatch(syncMultisigs(multisigs));
  }, [multisigs, dispatch]);

  handleError(query.error);

  return query;
};
