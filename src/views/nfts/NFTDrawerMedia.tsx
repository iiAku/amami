import { Image, cn } from "@amami/components";
import {
  type NFTBalanceWithOwner,
  artifactUri,
  displayImageUri,
  isPlaceholderNftUri,
  mimeType,
  thumbnailUri,
  tokenName,
} from "@amami/core";
import { getIPFSurl } from "@amami/tezos";

import { type ReactNode, useState } from "react";

type LargeMedia = { kind: "image" | "video"; src: string };

/**
 * Returns the media to try after the thumbnail, in priority order: the display
 * image first and the artifact afterwards, when it can be displayed. Placeholder
 * CIDs are skipped so the real artwork is reached directly.
 */
const getLargeMediaCandidates = (
  nft: NFTBalanceWithOwner,
  thumbnailUrl: string | undefined
): LargeMedia[] => {
  const artifactUrl = getIPFSurl(artifactUri(nft));
  const displayUrl = getIPFSurl(displayImageUri(nft));
  const mime = mimeType(nft)?.toLowerCase() ?? "";
  const candidates: LargeMedia[] = [];

  if (displayUrl && displayUrl !== thumbnailUrl) {
    candidates.push({ kind: "image", src: displayUrl });
  }

  const displayIsAlreadyCandidate = candidates.some(candidate => candidate.src === artifactUrl);

  if (
    artifactUrl &&
    artifactUrl !== thumbnailUrl &&
    !displayIsAlreadyCandidate
  ) {
    if (mime.startsWith("video/")) {
      candidates.push({ kind: "video", src: artifactUrl });
    } else if (!mime || mime.startsWith("image/")) {
      candidates.push({ kind: "image", src: artifactUrl });
    }
  }

  return candidates.filter(candidate => !isPlaceholderNftUri(candidate.src));
};

/**
 * Drawer preview that shows the thumbnail immediately and upgrades it one
 * source at a time (display, then artifact) as each one becomes ready. If no
 * large media can be loaded (videos that fail, HTML artifacts, broken URLs...)
 * the thumbnail remains visible.
 */
export const NFTDrawerMedia = ({
  nft,
  children,
}: {
  nft: NFTBalanceWithOwner;
  children?: ReactNode;
}) => {
  const thumbnailUrl = getIPFSurl(thumbnailUri(nft));
  const displayUrl = getIPFSurl(displayImageUri(nft));
  const candidates = getLargeMediaCandidates(nft, thumbnailUrl);
  const name = tokenName(nft);

  const [seenNft, setSeenNft] = useState(nft);
  const [readyIndex, setReadyIndex] = useState(-1);
  const [probeIndex, setProbeIndex] = useState(0);

  // The drawer preview can be reused for another NFT: restart the ladder.
  if (nft !== seenNft) {
    setSeenNft(nft);
    setReadyIndex(-1);
    setProbeIndex(0);
  }

  const isLargeVisible = readyIndex >= 0;

  const onLargeReady = (index: number) => {
    setReadyIndex(index);
    setProbeIndex(probed => Math.max(probed, index + 1));
  };

  const onLargeError = (index: number) => {
    if (readyIndex === index) {
      setReadyIndex(-1);
    }
    setProbeIndex(probed => Math.max(probed, index + 1));
  };

  const largeMediaClassName = (isVisible: boolean) =>
    cn(
      `
        absolute inset-bs-0 z-2 object-contain block-121.5 inline-121.5
        motion-safe:transition-opacity
      `,
      isVisible ? "opacity-100" : "opacity-0"
    );

  // Render the newest ready candidate plus the one being probed; earlier
  // candidates are unmounted once a better one is ready.
  const renderedIndices = [...new Set([readyIndex, probeIndex])].filter(
    index => candidates[index]
  );

  return (
    <div className="
      relative overflow-hidden rounded-sm block-121.5 inline-121.5
    ">
      <Image
        alt={name ?? ""}
        className={cn(
          `
            absolute inset-bs-0 z-1 object-contain block-121.5 inline-121.5
            motion-safe:transition-opacity
          `,
          isLargeVisible ? "opacity-0" : "opacity-100"
        )}
        data-testid="nft-image"
        fallbackSrc={displayUrl}
        src={thumbnailUrl}
      />
      {renderedIndices.map(index => {
        const candidate = candidates[index];
        const isVisible = index === readyIndex;

        return candidate.kind === "image" ? (
          <Image
            alt=""
            className={largeMediaClassName(isVisible)}
            data-testid="nft-large-image"
            fetchPriority="low"
            key={candidate.src}
            onError={() => onLargeError(index)}
            onLoad={() => onLargeReady(index)}
            src={candidate.src}
          />
        ) : (
          <video
            autoPlay
            className={largeMediaClassName(isVisible)}
            data-testid="nft-large-video"
            key={candidate.src}
            loop
            muted
            onCanPlay={() => onLargeReady(index)}
            onError={() => onLargeError(index)}
            playsInline
            src={candidate.src}
          />
        );
      })}
      {children}
    </div>
  );
};
