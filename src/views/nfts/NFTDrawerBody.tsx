import { type NFTBalanceWithOwner, fullId } from "@amami/core";
import { Button, useDynamicModalActions } from "@amami/components";
import { useGetOwnedAccount } from "@amami/state";
import { parsePkh } from "@amami/tezos";

import { NFTDrawerCard } from "./NFTDrawerCard";
import { AddressPill } from "../../components/AddressPill/AddressPill";
import { CloseDrawerButton } from "../../components/CloseDrawerButton";
import { FormPage as SendNFTForm } from "../../components/SendFlow/NFT/FormPage";

export const NFTDrawerBody = ({
  nft,
  onCloseDrawer,
  closeLabel,
}: {
  nft: NFTBalanceWithOwner;
  onCloseDrawer: () => void;
  closeLabel?: string;
}) => {
  const getAccount = useGetOwnedAccount();
  const { openWith } = useDynamicModalActions();

  return (
    <>
      <div
        className="flex items-center justify-between pbe-4 text-gray-400"
        data-testid="nft-drawer-body"
      >
        <AddressPill address={parsePkh(nft.owner)} />
        <CloseDrawerButton ariaLabel={closeLabel} onClose={onCloseDrawer} />
      </div>
      <div className="flex flex-1 flex-col min-block-0">
        <div className="flex-1 overflow-y-auto pe-6 min-block-0">
          <NFTDrawerCard key={`${nft.owner}:${fullId(nft)}`} nft={nft} />
        </div>
        <div className="shrink-0 border-t border-gray-800 pbs-4">
          <Button
            className="inline-full"
            onClick={() =>
              openWith(<SendNFTForm nft={nft} sender={getAccount(nft.owner)} />)
            }
          >
            Send
          </Button>
        </div>
      </div>
    </>
  );
};
