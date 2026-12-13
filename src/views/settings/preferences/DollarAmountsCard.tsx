import { settingsActions, useAppDispatch, useShowDollarAmounts } from "@amami/state";

import { SettingsSwitchCard } from "../../../components/SettingsRows";

export const DollarAmountsCard = () => {
  const showDollarAmounts = useShowDollarAmounts();
  const dispatch = useAppDispatch();

  return (
    <SettingsSwitchCard
      checked={showDollarAmounts}
      label="Dollar amounts"
      onCheckedChange={({ checked }) => dispatch(settingsActions.setShowDollarAmounts(checked))}
    />
  );
};
