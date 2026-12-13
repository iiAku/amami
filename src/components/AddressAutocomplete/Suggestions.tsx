import { type RefObject, useLayoutEffect, useState } from "react";

import { type Contact } from "@amami/core";
import { parsePkh } from "@amami/tezos";
import { List, Portal } from "@amami/components";

import { AccountListRow } from "../AccountSelector/AccountListRow";

const SUGGESTIONS_MAX_HEIGHT = 300;
const SUGGESTIONS_GAP = 4;

type SuggestionsPlacement = "bottom" | "top";

type SuggestionsPosition = {
  bottom?: number;
  left: number;
  maxHeight: number;
  placement: SuggestionsPlacement;
  top?: number;
  width: number;
};

export const Suggestions = ({
  anchorRef,
  contacts,
  hideBalance,
  onChange,
  placement = "bottom",
}: {
  anchorRef: RefObject<HTMLElement | null>;
  contacts: Contact[];
  hideBalance: boolean;
  onChange: (name: string) => void;
  placement?: "bottom" | "top" | "auto";
}) => {
  const [position, setPosition] = useState<SuggestionsPosition>();

  useLayoutEffect(() => {
    const updatePosition = () => {
      const anchor = anchorRef.current;

      if (!anchor) {
        return;
      }

      const rect = anchor.getBoundingClientRect();
      const spaceAbove = rect.top - SUGGESTIONS_GAP;
      const spaceBelow = window.innerHeight - rect.bottom - SUGGESTIONS_GAP;
      const resolvedPlacement: SuggestionsPlacement =
        placement === "auto"
          ? spaceBelow >= SUGGESTIONS_MAX_HEIGHT || spaceBelow >= spaceAbove
            ? "bottom"
            : "top"
          : placement;
      const availableSpace = resolvedPlacement === "top" ? spaceAbove : spaceBelow;

      setPosition({
        bottom:
          resolvedPlacement === "top"
            ? window.innerHeight - rect.top + SUGGESTIONS_GAP
            : undefined,
        left: rect.left,
        maxHeight: Math.min(SUGGESTIONS_MAX_HEIGHT, Math.max(availableSpace, 0)),
        placement: resolvedPlacement,
        top: resolvedPlacement === "bottom" ? rect.bottom + SUGGESTIONS_GAP : undefined,
        width: rect.width,
      });
    };

    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);

    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [anchorRef, placement]);

  if (contacts.length === 0) {
    return null;
  }

  return (
    <Portal>
      <List.Root
        className="
          fixed z-50 list-none overflow-y-auto rounded-lg border border-gray-600
          bg-gray-800 p-1
        "
        data-placement={position?.placement ?? placement}
        data-testid="suggestions-list"
        style={{
          bottom: position?.bottom,
          left: position?.left,
          maxHeight: position?.maxHeight,
          top: position?.top,
          visibility: position ? "visible" : "hidden",
          width: position?.width,
        }}
      >
        {contacts.map(contact => (
          <List.Item
            className="
              rounded-md px-2 py-1 inline-full
              hover:bg-gray-700/60
            "
            data-testid={`suggestion-${contact.pkh}`}
            key={contact.pkh}
            onMouseDown={() => {
              // onMouseDown is the only way for this to fire before the onBlur callback of the Input
              // https://stackoverflow.com/a/28963938/6797267
              onChange(contact.pkh);
            }}
          >
            <AccountListRow address={parsePkh(contact.pkh)} hideBalance={hideBalance} />
          </List.Item>
        ))}
      </List.Root>
    </Portal>
  );
};
