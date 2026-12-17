import { type AmamiStore, makeStore } from "@amami/state";

import { ConnectOrCreate } from "./ConnectOrCreate";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

const goToStepMock = vi.fn();

const fixture = () => <ConnectOrCreate goToStep={goToStepMock} />;

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  goToStepMock.mockClear();
});

describe("<ConnectOrCreate />", () => {
  test("renders the title and subtitle", () => {
    render(fixture(), { store });

    expect(screen.getByRole("heading", { name: "Add Account" })).toBeInTheDocument();
    expect(
      screen.getByText("Create a new wallet, import an existing one, or generate a tz4 address.")
    ).toBeInTheDocument();
  });

  test("Create new Account", async () => {
    const user = userEvent.setup();
    render(fixture(), { store });

    const confirmBtn = screen.getByRole("button", {
      name: "Create a new Account",
    });
    await act(() => user.click(confirmBtn));

    expect(goToStepMock).toHaveBeenCalledTimes(1);
    expect(goToStepMock).toHaveBeenCalledWith({ type: "notice" });
  });

  test("I already have a wallet", async () => {
    const user = userEvent.setup();
    render(fixture(), { store });

    const confirmBtn = screen.getByRole("button", {
      name: "I already have a wallet",
    });
    await act(() => user.click(confirmBtn));

    expect(goToStepMock).toHaveBeenCalledTimes(1);
    expect(goToStepMock).toHaveBeenCalledWith({ type: "connectOptions" });
  });

  test("Generate tz4 address", async () => {
    const user = userEvent.setup();
    render(fixture(), { store });

    const generateBtn = screen.getByRole("button", {
      name: "Generate tz4 address",
    });
    await act(() => user.click(generateBtn));

    expect(goToStepMock).toHaveBeenCalledTimes(1);
    expect(goToStepMock).toHaveBeenCalledWith({
      type: "nameAccount",
      account: { type: "generated_tz4" },
    });
  });
});
