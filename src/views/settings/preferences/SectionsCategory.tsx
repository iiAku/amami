import { settingsActions, useAppDispatch, useHiddenSections } from "@amami/state";

import { SettingsSwitchCard } from "../../../components/SettingsRows";
import { HIDEABLE_NAV_ITEMS } from "../../../components/navigation";

export const SectionsCategory = () => {
  const hiddenSections = useHiddenSections();
  const dispatch = useAppDispatch();

  return HIDEABLE_NAV_ITEMS.map(item => (
    <SettingsSwitchCard
      checked={!hiddenSections.includes(item.to)}
      key={item.to}
      label={item.label}
      onCheckedChange={({ checked }) =>
        dispatch(settingsActions.setSectionVisible({ section: item.to, visible: checked }))
      }
    />
  ));
};
