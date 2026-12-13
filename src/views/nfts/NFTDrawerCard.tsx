import { Accordion, Card } from "@amami/components";
import { type NFTBalanceWithOwner, tokenName } from "@amami/core";

import { AttributesAccordionItem } from "./drawer/AttributesAccordionItem";
import { NftSectionTrigger } from "./drawer/NftSectionTrigger";
import { PropertiesAccordionItem } from "./drawer/PropertiesAccordionItem";
import { TagsSection } from "./drawer/TagsSection";
import { NFTDrawerMedia } from "./NFTDrawerMedia";
import { JsonBlock } from "../../components/AccountDrawer/JsonBlock";
import { NFTOwnedCountBadge } from "../../components/NFTOwnedCountBadge";

export const NFTDrawerCard = ({ nft }: { nft: NFTBalanceWithOwner }) => {
  const name = tokenName(nft);

  return (
    <div>
      <Card.Root className="
        relative aspect-square overflow-hidden rounded-lg bg-gray-800 inline-full
      ">
        <Card.Body className="relative block-full p-0">
          <NFTDrawerMedia nft={nft}>
            <NFTOwnedCountBadge
              balance={nft.balance}
              className="inset-s-4 inset-bs-4 block-6"
            />
            <div className="
              absolute inset-s-0 inset-e-0 inset-be-0 z-3 flex flex-col gap-1.5
              bg-linear-to-t from-gray-900/95 via-gray-900/60 to-transparent
              p-4 pt-12
            ">
              {name && (
                <h2 className="text-lg/tight font-semibold" data-testid="nft-name">
                  {name}
                </h2>
              )}
              <TagsSection nft={nft} />
            </div>
          </NFTDrawerMedia>
        </Card.Body>
      </Card.Root>

      {nft.metadata.description && (
        <p className="mbs-4 text-sm/normal text-gray-400" data-testid="nft-description">
          {nft.metadata.description}
        </p>
      )}

      <Accordion.Root
        className="mbs-5"
        defaultValue={["properties", "attributes"]}
        multiple
      >
        <PropertiesAccordionItem nft={nft} />
        <AttributesAccordionItem nft={nft} />

        <Accordion.Item className="mbs-6" value="json">
          <NftSectionTrigger title="JSON" />
          <Accordion.ItemContent>
            <Accordion.ItemBody className="pbe-4">
              <JsonBlock
                className="border-s-2 border-gray-700 ps-3 text-gray-300"
                value={nft}
              />
            </Accordion.ItemBody>
          </Accordion.ItemContent>
        </Accordion.Item>
      </Accordion.Root>
    </div>
  );
};
