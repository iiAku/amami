import { type NativeMultisigDecodedOperation } from "@amami/core";
import { parsePkh, prettyTezAmount } from "@amami/tezos";
import { OpKind } from "@taquito/rpc";

import { type ReactNode } from "react";

import { AddressPill } from "../../AddressPill/AddressPill";

const OperationRow = ({
  children,
  index,
  operation,
}: {
  children: ReactNode;
  index: number;
  operation: NativeMultisigDecodedOperation;
}) => (
  <div
    className="
      border-be border-gray-800 py-3
      last:border-transparent
    "
    data-testid={`decoded-signing-operation-${index}`}
  >
    <p className="mbe-1 font-mono text-xs text-gray-450">Operation {index + 1}</p>
    {children}
    <p className="mbs-2 font-mono text-[11px] text-gray-450">
      Fee {prettyTezAmount(operation.fee)} · Counter {operation.counter}
    </p>
  </div>
);

export const NativeMultisigSigningOperation = ({
  index,
  operation,
}: {
  index: number;
  operation: NativeMultisigDecodedOperation;
}) => {
  switch (operation.kind) {
    case OpKind.REVEAL:
      return (
        <OperationRow index={index} operation={operation}>
          <p className="text-sm font-semibold">Reveal multisig account</p>
          <p className="mbs-1 text-xs text-gray-400">Public key</p>
          <p
            className="font-mono text-xs break-all text-gray-300"
            data-testid="decoded-reveal-public-key"
          >
            {operation.public_key}
          </p>
          {operation.proof && (
            <p className="mbs-1 text-xs text-gray-450">Reveal proof included</p>
          )}
        </OperationRow>
      );

    case OpKind.TRANSACTION:
      if (operation.parameters) {
        const { entrypoint } = operation.parameters;
        if (operation.destination === operation.source && entrypoint === "stake") {
          return (
            <OperationRow index={index} operation={operation}>
              <p className="text-sm font-semibold">
                Stake {prettyTezAmount(operation.amount)}
              </p>
            </OperationRow>
          );
        }
        if (operation.destination === operation.source && entrypoint === "unstake") {
          return (
            <OperationRow index={index} operation={operation}>
              <p className="text-sm font-semibold">
                Unstake {prettyTezAmount(operation.amount)}
              </p>
            </OperationRow>
          );
        }
        if (
          operation.destination === operation.source &&
          entrypoint === "finalize_unstake"
        ) {
          return (
            <OperationRow index={index} operation={operation}>
              <p className="text-sm font-semibold">Finalize unstake</p>
            </OperationRow>
          );
        }

        return (
          <OperationRow index={index} operation={operation}>
            <p className="text-sm font-semibold">
              {entrypoint === "transfer" ? "Token transfer" : "Contract call"}
            </p>
            <div className="mbs-1 flex flex-wrap items-center gap-1">
              <p className="text-xs text-gray-400">Contract</p>
              <AddressPill address={parsePkh(operation.destination)} />
            </div>
            {operation.amount !== "0" && (
              <p className="mbs-1 text-xs text-gray-400">
                Value:{" "}
                <span className="font-mono text-gray-200">
                  {prettyTezAmount(operation.amount)}
                </span>
              </p>
            )}
            <p className="mbs-1 text-xs text-gray-400">
              Entrypoint: <span className="font-mono text-gray-200">{entrypoint}</span>
            </p>
            <details className="mbs-2">
              <summary className="cursor-pointer text-xs text-gray-400">Parameters</summary>
              <pre className="
                mbs-1 overflow-x-auto rounded-sm bg-gray-800 p-2 font-mono
                text-[11px] text-gray-300
              ">
                {JSON.stringify(operation.parameters.value, null, 2)}
              </pre>
            </details>
          </OperationRow>
        );
      }

      return (
        <OperationRow index={index} operation={operation}>
          <div className="flex flex-wrap items-center gap-1 text-sm">
            <span className="font-semibold">Send</span>
            <span className="font-mono font-semibold">
              {prettyTezAmount(operation.amount)}
            </span>
            <span className="text-gray-400">to</span>
            <AddressPill address={parsePkh(operation.destination)} />
          </div>
        </OperationRow>
      );

    case OpKind.DELEGATION:
      return (
        <OperationRow index={index} operation={operation}>
          <div className="flex flex-wrap items-center gap-1 text-sm">
            <span className="font-semibold">
              {operation.delegate ? "Delegate to" : "End delegation"}
            </span>
            {operation.delegate && <AddressPill address={parsePkh(operation.delegate)} />}
          </div>
        </OperationRow>
      );

    case OpKind.ORIGINATION:
      return (
        <OperationRow index={index} operation={operation}>
          <p className="text-sm font-semibold">Originate contract</p>
          <p className="mbs-1 text-xs text-gray-400">
            Balance:{" "}
            <span className="font-mono text-gray-200">
              {prettyTezAmount(operation.balance)}
            </span>
          </p>
          {operation.delegate && (
            <div className="mbs-1 flex flex-wrap items-center gap-1">
              <p className="text-xs text-gray-400">Delegate</p>
              <AddressPill address={parsePkh(operation.delegate)} />
            </div>
          )}
        </OperationRow>
      );
  }
};
