import { settingsActions, useAnimationsEnabled, useAppDispatch } from "@amami/state";

import { SettingsSwitchCard } from "../../../components/SettingsRows";

export const AnimationsCard = () => {
  const animationsEnabled = useAnimationsEnabled();
  const dispatch = useAppDispatch();

  return (
    <SettingsSwitchCard
      checked={animationsEnabled}
      label="Animations"
      onCheckedChange={({ checked }) => dispatch(settingsActions.setAnimationsEnabled(checked))}
    />
  );
};
