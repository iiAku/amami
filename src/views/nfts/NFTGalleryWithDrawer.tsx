import { type NFTBalance, type NFTBalanceWithOwner } from "@amami/core";
import { Drawer, Portal } from "@amami/components";
import { type RawPkh } from "@amami/tezos";

import { useEffect, useState } from "react";

import { NFTDrawerBody } from "./NFTDrawerBody";
import { NFTGallery } from "./NFTGallery";

export const NFTGalleryWithDrawer = ({
  nftsByOwner,
}: {
  nftsByOwner: Record<RawPkh, NFTBalance[] | undefined>;
}) => {
  const [drawerNFT, setDrawerNFT] = useState<NFTBalanceWithOwner | undefined>(undefined);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDrawerOpen(false);
      }
    };
    document.addEventListener("keydown", onEscape);

    return () => document.removeEventListener("keydown", onEscape);
  }, []);

  const openDrawer = (nft: NFTBalanceWithOwner) => {
    setDrawerNFT(nft);
    setIsDrawerOpen(true);
  };

  const closeDrawer = () => {
    setIsDrawerOpen(false);
  };

  return (
    <>
      <NFTGallery
        nftsByOwner={nftsByOwner}
        onSelectNFT={openDrawer}
        selectedNFT={drawerNFT}
      />

      <Drawer.Root
        onExitComplete={() => setDrawerNFT(undefined)}
        onOpenChange={e => {
          if (!e.open) {
            closeDrawer();
          }
        }}
        open={isDrawerOpen}
        placement="end"
        preventScroll={false}
      >
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content>
              <Drawer.Body className="flex flex-col">
                {drawerNFT && (
                  <NFTDrawerBody nft={drawerNFT} onCloseDrawer={closeDrawer} />
                )}
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );
};
