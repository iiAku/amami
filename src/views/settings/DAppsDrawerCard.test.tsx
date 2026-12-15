import { WalletClient } from "@amami/state";
import { PAIRING_REQUEST_PAYLOAD, PAIRING_REQUEST_PEER_INFO } from "@amami/test-utils";

import { DAppsDrawerCard } from "./DAppsDrawerCard";
import { act, render, screen, userEvent, waitFor } from "../../mocks/testUtils";

describe("<DAppsDrawerCard />", () => {
  it("has the drawer closed by default", () => {
    render(<DAppsDrawerCard />);

    expect(screen.queryByTestId("drawer-body")).not.toBeInTheDocument();
  });

  it("opens the drawer on card click", async () => {
    const user = userEvent.setup();

    render(<DAppsDrawerCard />);

    await act(() => user.click(screen.getByText("dApps")));

    expect(screen.getByTestId("drawer-body")).toBeVisible();
  });

  it("shows instructions for connecting a dApp", async () => {
    const user = userEvent.setup();

    render(<DAppsDrawerCard />);

    await act(() => user.click(screen.getByText("dApps")));

    expect(
      screen.getByText("Connect a dApp using an octez.connect (Beacon) pairing request.")
    ).toBeInTheDocument();
    expect(screen.getByText("Copy the pairing request shown by the dApp.")).toBeInTheDocument();
    expect(
      screen.getByText("Press the button below. Amami will read it from your clipboard.")
    ).toBeInTheDocument();
  });

  it("calls addPeer on button click with the copied text", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "readText").mockResolvedValue(PAIRING_REQUEST_PAYLOAD);
    const mockAddPeer = vi.spyOn(WalletClient, "addPeer");

    render(<DAppsDrawerCard />);

    await act(() => user.click(screen.getByText("dApps")));
    await act(() => user.click(screen.getByText("Connect with Copied Pairing Request")));

    await waitFor(() =>
      expect(mockAddPeer).toHaveBeenCalledWith(PAIRING_REQUEST_PEER_INFO)
    );
  });

  it("renders the dapps list", async () => {
    const user = userEvent.setup();

    render(<DAppsDrawerCard />);

    await act(() => user.click(screen.getByText("dApps")));

    expect(screen.getByTestId(/beacon-peers/)).toBeVisible();
  });
});
