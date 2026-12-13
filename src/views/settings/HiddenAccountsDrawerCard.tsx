import { Drawer, Portal, useDisclosure } from "@amami/components";

import { SettingsDrawerHeader } from "./SettingsDrawerHeader";

import { HiddenAccountsDrawerBody } from "./HiddenAccountsDrawerBody";
import { SettingsCardWithDrawerIcon } from "../../components/SettingsRows";

export const HiddenAccountsDrawerCard = () => {
  const { open: isDrawerOpen, onClose: closeDrawer, onOpen: openDrawer } = useDisclosure();

  return (
    <>
      <SettingsCardWithDrawerIcon
        left="Hidden accounts"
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
              <Drawer.Body data-testid="drawer-body">
                <SettingsDrawerHeader onClose={closeDrawer} title="Hidden accounts" />
                <HiddenAccountsDrawerBody />
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );
};
