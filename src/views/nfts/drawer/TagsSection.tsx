import { type NFTBalance } from "@amami/core";
import { Capsule } from "@amami/components";

export const TagsSection = ({ nft }: { nft: NFTBalance }) => {
  const tags = nft.metadata.tags;
  if (!tags || tags.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-wrap gap-2" data-testid="tags-section">
      {tags.map(tag => (
        <Capsule
          className="rounded-md bg-gray-800 px-2 py-1"
          data-testid="nft-tag"
          key={tag}
        >
          {tag}
        </Capsule>
      ))}
    </div>
  );
};
