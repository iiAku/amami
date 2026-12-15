import { type APIRequestContext } from "@playwright/test";

export const TZKT_API = "https://api.shadownet.tzkt.io";

export type AccountInfo = {
  balance?: number;
  delegate?: { address: string };
  stakedBalance?: number;
};

export const getAccount = async (
  request: APIRequestContext,
  pkh: string
): Promise<AccountInfo> => {
  const response = await request.get(`${TZKT_API}/v1/accounts/${pkh}`);

  return response.ok() ? response.json().catch(() => ({})) : {};
};

export const getBalance = async (request: APIRequestContext, pkh: string): Promise<number> =>
  (await getAccount(request, pkh)).balance ?? 0;

export const getDelegate = async (
  request: APIRequestContext,
  pkh: string
): Promise<string | undefined> => (await getAccount(request, pkh)).delegate?.address;

export const getStakedBalance = async (
  request: APIRequestContext,
  pkh: string
): Promise<number> => (await getAccount(request, pkh)).stakedBalance ?? 0;

export type StakingAction = {
  action: "stake" | "unstake";
  requestedAmount: number;
  status: string;
};

/** Staking operations sent by the account, newest first. */
export const getStakingActions = async (
  request: APIRequestContext,
  pkh: string
): Promise<StakingAction[]> => {
  const response = await request.get(
    `${TZKT_API}/v1/operations/staking?sender=${pkh}&sort.desc=id&limit=50` +
      `&select=action,requestedAmount,status`
  );

  return response.ok() ? response.json().catch(() => []) : [];
};

// The chain rejects delegating to the current delegate (`delegate.unchanged`).
export const getBaker = async (
  request: APIRequestContext,
  currentDelegate?: string
): Promise<string> => {
  const response = await request.get(
    `${TZKT_API}/v1/delegates?active=true&select=address&limit=10`
  );
  const bakers: string[] = await response.json();

  return bakers.find(baker => baker !== currentDelegate) ?? bakers[0];
};
