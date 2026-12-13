import { type NFTBalance, mockNFTBalance } from "@amami/core";
import { getIPFSurl, mockImplicitAddress } from "@amami/tezos";

import { NFTDrawerMedia } from "./NFTDrawerMedia";
import { fireEvent, render, screen } from "../../mocks/testUtils";

const THUMBNAIL_URI = "ipfs://thumbnail";
const ARTIFACT_URI = "ipfs://artifact";
const PLACEHOLDER_URI = "ipfs://QmNrhZHUaEqxhyLfqoq1mtHSipkWHeT31LNHb1QEbDHgnc";
const THUMBNAIL_URL = getIPFSurl(THUMBNAIL_URI) ?? "";
const ARTIFACT_URL = getIPFSurl(ARTIFACT_URI) ?? "";
const DISPLAY_URL = getIPFSurl(mockNFTBalance(0).displayUri) ?? "";

const fixture = (nft: NFTBalance) => (
  <NFTDrawerMedia nft={{ ...nft, owner: mockImplicitAddress(0).pkh }} />
);

const mockNFTWithMedia = (mimeType = "image/png") => {
  const nft = mockNFTBalance(0);
  nft.metadata.thumbnailUri = THUMBNAIL_URI;
  nft.metadata.artifactUri = ARTIFACT_URI;
  nft.metadata.formats = [{ mimeType, uri: ARTIFACT_URI }];
  return nft;
};

const largeImageBySrc = (url: string) =>
  screen.getAllByTestId("nft-large-image").find(element => element.getAttribute("src") === url);

describe("NFTDrawerMedia", () => {
  it("shows the thumbnail, then the display image, then the artifact as each loads", () => {
    render(fixture(mockNFTWithMedia()));

    const thumbnail = screen.getByTestId("nft-image");
    const display = screen.getByTestId("nft-large-image");

    expect(thumbnail.parentElement).toHaveClass("aspect-square");
    expect(thumbnail).toHaveAttribute("src", THUMBNAIL_URL);
    expect(thumbnail).toHaveClass("opacity-100");
    expect(display).toHaveAttribute("src", DISPLAY_URL);
    expect(display).toHaveClass("opacity-0");

    fireEvent.load(display);

    expect(thumbnail).toHaveClass("opacity-0");
    expect(display).toHaveClass("opacity-100");

    const artifact = largeImageBySrc(ARTIFACT_URL);
    expect(artifact).toHaveClass("opacity-0");

    fireEvent.load(artifact!);

    expect(screen.getAllByTestId("nft-large-image")).toHaveLength(1);
    expect(screen.getByTestId("nft-large-image")).toHaveAttribute("src", ARTIFACT_URL);
    expect(screen.getByTestId("nft-large-image")).toHaveClass("opacity-100");
    expect(thumbnail).toHaveClass("opacity-0");
  });

  it("keeps the display image when the artifact fails", () => {
    render(fixture(mockNFTWithMedia()));

    fireEvent.load(screen.getByTestId("nft-large-image"));
    fireEvent.error(largeImageBySrc(ARTIFACT_URL)!);

    const display = screen.getByTestId("nft-large-image");
    expect(display).toHaveAttribute("src", DISPLAY_URL);
    expect(display).toHaveClass("opacity-100");
    expect(screen.getByTestId("nft-image")).toHaveClass("opacity-0");
  });

  it("keeps the thumbnail when no large media can be loaded", () => {
    render(fixture(mockNFTWithMedia()));

    fireEvent.error(screen.getByTestId("nft-large-image"));
    fireEvent.error(screen.getByTestId("nft-large-image"));

    expect(screen.queryByTestId("nft-large-image")).not.toBeInTheDocument();
    expect(screen.getByTestId("nft-image")).toHaveClass("opacity-100");
  });

  it("plays video artifacts after the display image and returns to the thumbnail if they fail", () => {
    render(fixture(mockNFTWithMedia("video/mp4")));

    const thumbnail = screen.getByTestId("nft-image");
    fireEvent.load(screen.getByTestId("nft-large-image"));

    const video = screen.getByTestId("nft-large-video");
    expect(video).toHaveAttribute("src", ARTIFACT_URL);
    expect(video).toHaveClass("opacity-0");
    expect(screen.getByTestId("nft-large-image")).toHaveClass("opacity-100");

    fireEvent.canPlay(video);

    expect(screen.queryByTestId("nft-large-image")).not.toBeInTheDocument();
    expect(video).toHaveClass("opacity-100");
    expect(thumbnail).toHaveClass("opacity-0");

    fireEvent.error(video);

    expect(screen.queryByTestId("nft-large-video")).not.toBeInTheDocument();
    expect(screen.queryByTestId("nft-large-image")).not.toBeInTheDocument();
    expect(thumbnail).toHaveClass("opacity-100");
  });

  it("doesn't try to display html artifacts as images", () => {
    render(fixture(mockNFTWithMedia("text/html")));

    expect(screen.getAllByTestId("nft-large-image")).toHaveLength(1);
    expect(screen.getByTestId("nft-large-image")).toHaveAttribute("src", DISPLAY_URL);
  });

  it("skips placeholder displays and reaches the artifact directly", () => {
    const nft = mockNFTWithMedia();
    nft.displayUri = PLACEHOLDER_URI;
    nft.metadata.displayUri = PLACEHOLDER_URI;

    render(fixture(nft));

    expect(screen.getAllByTestId("nft-large-image")).toHaveLength(1);
    expect(screen.getByTestId("nft-large-image")).toHaveAttribute("src", ARTIFACT_URL);
  });
});
