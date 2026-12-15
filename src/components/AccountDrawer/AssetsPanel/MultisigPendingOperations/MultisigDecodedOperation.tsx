import { type Operation, tokenNameSafe, tokenPrettyAmount } from "@amami/core";
import { useGetToken } from "@amami/state";
import { prettyTezAmount } from "@amami/tezos";
import { CustomError } from "@amami/utils";

import { tokenTitle } from "../../../OperationDetails/tokenTitle";
import { OutgoingArrow } from "../../../../assets/icons";
import { AddressPill } from "../../../AddressPill/AddressPill";

export const MultisigDecodedOperation = ({ operation }: { operation: Operation }) => {
  switch (operation.type) {
    case "delegation":
      return (
        <div className="my-6 flex items-center" data-testid="decoded-item-delegate">
          <p className="me-0.75 text-[14px] text-gray-450">Delegate to:</p>
          <AddressPill address={operation.recipient} />
        </div>
      );

    case "undelegation":
      return (
        <div className="my-6" data-testid="decoded-item-undelegate">
          <p className="text-[14px] text-gray-450">End Delegation</p>
        </div>
      );

    case "tez":
    case "fa1.2":
    case "fa2":
      return (
        <div>
          <MultisigOperationAmount operation={operation} />
          <div className="mbs-2 flex items-center">
            <p className="me-0.75 text-[14px] text-gray-450">Send to:</p>
            <AddressPill address={operation.recipient} />
          </div>
        </div>
      );

    case "contract_origination":
    case "contract_call":
    case "stake":
    case "unstake":
    case "finalize_unstake":
      throw new CustomError(`${operation.type} is not supported yet`);
  }
};

const MultisigOperationAmount = ({ operation }: { operation: Operation }) => {
  const getToken = useGetToken();

  switch (operation.type) {
    case "tez":
      return (
        <div className="flex items-center" data-testid="decoded-tez-amount">
          <OutgoingArrow />
          <p className="ms-2 text-center text-[14px] font-semibold text-orange">
            -{prettyTezAmount(operation.amount)}
          </p>
        </div>
      );

    case "fa1.2":
    case "fa2": {
      const asset = getToken(operation.contract.pkh, operation.tokenId);

      if (!asset) {
        return (
          <div>
            <div className="flex items-center" data-testid="decoded-fa-amount">
              <OutgoingArrow />
              <p className="
                ms-2 text-center text-[14px] font-semibold text-orange
              ">
                -{tokenTitle(undefined, operation.amount)}
              </p>
            </div>
            <div className="mbs-2 flex items-center" data-testid="decoded-fa-token">
              <p className="me-0.75 text-[14px] text-gray-450">Token:</p>
              <AddressPill address={operation.contract} />
              <p className="ms-1 text-[14px] text-gray-450">#{operation.tokenId}</p>
            </div>
          </div>
        );
      }
      const name = tokenNameSafe(asset);
      const isNFT = asset.type === "nft";

      return (
        <div className="flex items-center" data-testid="decoded-fa-amount">
          <OutgoingArrow />
          <div className="ms-2 text-center text-orange">
            {isNFT ? (
              <>
                <p className="me-0.75 inline text-[14px] font-semibold">{operation.amount}</p>
                <p className="inline text-[14px] font-semibold text-white">{name}</p>
              </>
            ) : (
              <p className="text-[14px] font-semibold">
                -{tokenPrettyAmount(operation.amount, asset, { showSymbol: true })}
              </p>
            )}
          </div>
        </div>
      );
    }
    case "delegation":
    case "undelegation":
    case "contract_origination":
    case "contract_call":
    case "stake":
    case "unstake":
    case "finalize_unstake":
      return null;
  }
};
