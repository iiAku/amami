import {
  Button,
  IconButton,
  cn,
  useDynamicModalActions,
} from "@amami/components";
import { assetsActions, useAppDispatch, useIsLoading, useLastTimeUpdated } from "@amami/state";

import { differenceInMinutes, formatDistance } from "@amami/utils";
import {
  type PropsWithChildren,
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useLocation } from "react-router";

import { AppHeaderStrip } from "./AppHeaderStrip";
import { useOpenBuyTez } from "./BuyTez/useOpenBuyTez";
import { FetchingIcon } from "../assets/icons";
import { FormPage as SendTezForm } from "./SendFlow/Tez/FormPage";
import { CheckIcon } from "../assets/icons/CheckIcon";

const UpdateButton = memo(function UpdateButton() {
  const lastTimeUpdated = useLastTimeUpdated();

  if (lastTimeUpdated === null) {
    return null;
  }

  return <UpdateButtonContent lastTimeUpdated={lastTimeUpdated} />;
});

const ManualRefetchWatcher = ({ onDone }: { onDone: () => void }) => {
  const isLoading = useIsLoading();
  const hasStarted = useRef(false);

  useEffect(() => {
    if (isLoading) {
      hasStarted.current = true;
    } else if (hasStarted.current) {
      onDone();
    }
  }, [isLoading, onDone]);

  return null;
};

const UpdateButtonContent = ({ lastTimeUpdated }: { lastTimeUpdated: string }) => {
  const dispatch = useAppDispatch();
  const [showUpdatedJustNow, setShowUpdatedJustNow] = useState(false);
  const [isManualRefetching, setIsManualRefetching] = useState(false);

  const onManualRefetchDone = useCallback(() => {
    setIsManualRefetching(false);
    setShowUpdatedJustNow(true);
  }, []);

  useEffect(() => {
    if (!showUpdatedJustNow) {
      return;
    }

    const timeout = setTimeout(() => setShowUpdatedJustNow(false), 1500);

    return () => clearTimeout(timeout);
  }, [showUpdatedJustNow]);

  const onClick = () => {
    setIsManualRefetching(true);
    dispatch(assetsActions.refetch());
  };

  const showLastTimeUpdated = differenceInMinutes(new Date(), new Date(lastTimeUpdated)) >= 2;

  return (
    <>
      {isManualRefetching && <ManualRefetchWatcher onDone={onManualRefetchDone} />}
      <div className="relative hidden text-xs text-gray-450 md:block">
        <span
          className={cn(
            "transition-opacity duration-200",
            showLastTimeUpdated && !showUpdatedJustNow ? "opacity-100" : "opacity-0"
          )}
        >
          {`Updated ${formatDistance(new Date(lastTimeUpdated), new Date())} ago`}
        </span>
        <span
          className={cn(
            "absolute inset-e-0 inset-bs-0 text-end transition-opacity duration-200",
            showUpdatedJustNow ? "opacity-100" : "opacity-0"
          )}
        >
          Updated just now
        </span>
      </div>
      <IconButton
        className={cn(
          `
            ms-2 me-8 rounded-md text-gray-400 transition-colors block-8 inline-8
            hover:bg-gray-800/70 hover:text-white
          `,
          (showUpdatedJustNow || isManualRefetching) && "pointer-events-none"
        )}
        aria-label="refetch"
        data-testid="refetch-button"
        disabled={showUpdatedJustNow}
        loading={isManualRefetching}
        onClick={onClick}
        variant="unstyled"
      >
        <span className="grid place-items-center block-6 inline-6">
          <FetchingIcon
            className={cn(
              "col-start-1 row-start-1 transition-opacity duration-200",
              showUpdatedJustNow ? "opacity-0" : "opacity-100 delay-200"
            )}
            stroke="currentColor"
          />
          <CheckIcon
            className={cn(
              `
                col-start-1 row-start-1 text-green transition-opacity
                duration-200
              `,
              showUpdatedJustNow ? "opacity-100" : "opacity-0"
            )}
            stroke="currentColor"
          />
        </span>
      </IconButton>
    </>
  );
};

const TopBarActions = memo(function TopBarActions() {
  const { openWith } = useDynamicModalActions();
  const openBuyTez = useOpenBuyTez();

  return (
    <>
      <Button onClick={openBuyTez} variant="tertiary">
        Buy Tez
      </Button>
      <Button className="ms-4" onClick={() => openWith(<SendTezForm />)}>
        Send
      </Button>
    </>
  );
});

export const TopBar = ({ title, subtitle }: { title: string; subtitle?: string }) => (
    <AppHeaderStrip topOffset={20}>
      <div className="flex items-center justify-between block-22">
        <div className="flex items-end">
          <h2 className="me-1.5 text-xl font-semibold">{title}</h2>
          <p className="text-xs text-gray-450" data-testid="nft-total-amount">
            {subtitle}
          </p>
        </div>
        <div className="flex items-center">
          <UpdateButton />
          <TopBarActions />
        </div>
      </div>
    </AppHeaderStrip>
  );

const PAGE_TITLES = [
  { path: "/home", title: "Accounts" },
  { path: "/nfts", title: "NFTs" },
  { path: "/operations", title: "Operations" },
  { path: "/rewards", title: "Rewards" },
  { path: "/tokens", title: "Tokens" },
  { path: "/address-book", title: "Address Book" },
  { path: "/settings", title: "Settings" },
  { path: "/help", title: "Help" },
  { path: "/batch", title: "Batch" },
];

const getPageTitle = (pathname: string) =>
  PAGE_TITLES.find(({ path }) => pathname === path || pathname.startsWith(`${path}/`))?.title ??
  "Accounts";

const PageSubtitleValueContext = createContext<string | undefined>(undefined);
const PageSubtitleSetterContext = createContext<(subtitle?: string) => void>(() => { });

export const PageSubtitleProvider = ({ children }: PropsWithChildren) => {
  const [subtitle, setSubtitle] = useState<string | undefined>(undefined);

  return (
    <PageSubtitleSetterContext.Provider value={setSubtitle}>
      <PageSubtitleValueContext.Provider value={subtitle}>
        {children}
      </PageSubtitleValueContext.Provider>
    </PageSubtitleSetterContext.Provider>
  );
};

export const usePageSubtitle = (subtitle?: string) => {
  const setSubtitle = useContext(PageSubtitleSetterContext);

  useEffect(() => {
    setSubtitle(subtitle);

    return () => setSubtitle(undefined);
  }, [setSubtitle, subtitle]);
};

export const PageTopBar = () => {
  const { pathname } = useLocation();
  const subtitle = useContext(PageSubtitleValueContext);

  return <TopBar subtitle={subtitle} title={getPageTitle(pathname)} />;
};
