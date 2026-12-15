import { type NFTBalance, metadataUri, mimeType, royalties } from "@amami/core";
import { useSelectedNetwork } from "@amami/state";
import { isAddressValid, parsePkh } from "@amami/tezos";
import { Accordion } from "@amami/components";

import { AddressPill } from "../../../components/AddressPill/AddressPill";
import { DetailRow } from "../../../components/DetailRow";
import { TruncatedTextWithTooltip } from "../../../components/TruncatedTextWithTooltip";
import { TzktLink } from "../../../components/TzktLink";
import { NftSectionTrigger } from "./NftSectionTrigger";

const royaltiesFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

const CreatorElement = ({ nft }: { nft: NFTBalance }) => {
  const firstCreator = Array.isArray(nft.metadata.creators)
    ? nft.metadata.creators[0]
    : undefined;
  if (typeof firstCreator !== "string") {
    return <>-</>;
  }
  if (isAddressValid(firstCreator)) {
    return <AddressPill className="me-1" address={parsePkh(firstCreator)} />;
  }
  return <TruncatedTextWithTooltip maxLength={15} text={firstCreator} />;
};

export const PropertiesAccordionItem = ({
  nft,
  unmountOnClose,
}: {
  nft: NFTBalance;
  unmountOnClose?: boolean;
}) => {
  const royaltyShares = royalties(nft);
  const totalRoyalties = royaltyShares.reduce((acc, royalty) => acc + royalty.share, 0);
  const formattedRoyalties = royaltiesFormatter.format(totalRoyalties);

  const network = useSelectedNetwork();

  return (
    <Accordion.Item className="border-be border-gray-700" value="properties">
      <NftSectionTrigger title="Properties" />

      <Accordion.ItemContent unmountOnClose={unmountOnClose}>
        <Accordion.ItemBody className="pbe-4">
          <DetailRow
            data-testid="nft-editions"
            label="Editions:"
            value={<span data-testid="nft-editions-value">{nft.totalSupply || "?"}</span>}
          />
          <DetailRow label="Token ID:" value={nft.tokenId} />
          <DetailRow
            data-testid="nft-royalty"
            label={`Royalties${royaltyShares.length > 1 ? ` (${royaltyShares.length})` : ""}:`}
            value={
              <span data-testid="nft-royalty-value">
                {royaltyShares.length > 0 ? formattedRoyalties + "%" : "-"}
              </span>
            }
          />
          <DetailRow
            data-testid="nft-mime"
            label="MIME type:"
            value={<span data-testid="nft-mime-value">{mimeType(nft) || "-"}</span>}
          />
          <DetailRow
            label="Contract:"
            value={<AddressPill className="me-1" address={parsePkh(nft.contract)} />}
          />
          <DetailRow
            label="Metadata:"
            value={
              <div className="flex items-center gap-1">
                <span>TzKT</span>
                <TzktLink url={metadataUri(nft, network)} />
              </div>
            }
          />
          <DetailRow
            data-testid="nft-creator"
            label="Creator:"
            value={
              <span data-testid="nft-creator-value">
                <CreatorElement nft={nft} />
              </span>
            }
          />
          <DetailRow
            className="border-transparent"
            label="License:"
            value={
              <p className="truncate" title={nft.metadata.rights}>
                {nft.metadata.rights || "-"}
              </p>
            }
          />
        </Accordion.ItemBody>
      </Accordion.ItemContent>
    </Accordion.Item>
  );
};
