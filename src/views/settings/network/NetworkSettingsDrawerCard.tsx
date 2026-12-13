import { Drawer, Portal, useDisclosure } from "@amami/components";

import { NetworkSettingsDrawerBody } from "./NetworkSettingsDrawerBody";
import { SettingsDrawerHeader } from "../SettingsDrawerHeader";
import { SettingsCardWithDrawerIcon } from "../../../components/SettingsRows";

export const NetworkSettingsDrawerCard = () => {
  const { open: isDrawerOpen, onClose: closeDrawer, onOpen: openDrawer } = useDisclosure();

  return (
    <>
      <SettingsCardWithDrawerIcon
        left="Network Settings"
        isSelected={isDrawerOpen}
        onClick={openDrawer}
      />
      <Drawer.Root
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
              <Drawer.Body>
                <SettingsDrawerHeader onClose={closeDrawer} title="Network Settings" />
                <NetworkSettingsDrawerBody />
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );
};
