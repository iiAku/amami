import { Drawer, Portal, useDisclosure } from "@amami/components";

import { SettingsDrawerHeader } from "./SettingsDrawerHeader";
import { ConnectDAppSection } from "./ConnectDAppSection";
import { SettingsCardWithDrawerIcon } from "../../components/SettingsRows";
import { BeaconPeers } from "../../utils/beacon/BeaconPeers";

export const DAppsDrawerCard = () => {
  const { open, onClose: closeDrawer, onOpen } = useDisclosure();

  return (
    <>
      <SettingsCardWithDrawerIcon left="dApps" isSelected={open} onClick={onOpen} />
      <Drawer.Root
        onOpenChange={e => {
          if (!e.open) {
            closeDrawer();
          }
        }}
        open={open}
        placement="end"
        preventScroll={false}
      >
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content>
              <Drawer.Body data-testid="drawer-body">
                <SettingsDrawerHeader onClose={closeDrawer} title="dApps" />
                <div>
                  <ConnectDAppSection />
                  <div className="mbs-8">
                    <BeaconPeers />
                  </div>
                </div>
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );
};
