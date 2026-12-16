import { type Address } from "@amami/tezos";

import { AddressTile } from "../AddressTile/AddressTile";
import { FormLabel } from "../FormLabel";

/** Read-only address field that mirrors the look of the send form inputs. */
export const AddressField = ({
  address,
  label,
  hideBalance,
  pkhVisibleChars,
}: {
  address: Address;
  label: string;
  hideBalance?: boolean;
  pkhVisibleChars?: number;
}) => (
  <div>
    <FormLabel size="sm">{label}</FormLabel>
    <div className="
      flex items-center rounded-md border border-gray-500 bg-gray-800 px-2
      block-12
    ">
      <AddressTile
        address={address}
        className="bg-transparent! p-0!"
        hideBalance={hideBalance}
        pkhVisibleChars={pkhVisibleChars}
        showFullAddress={pkhVisibleChars === undefined}
      />
    </div>
  </div>
);
