import { getManagerKey, isAccountRevealedOnChain } from "./fetch";
import { MAINNET } from "./Network";

const getManagerKeyMock = vi.hoisted(() => vi.fn());

vi.mock("@taquito/rpc", async () => ({
  ...(await vi.importActual("@taquito/rpc")),
  RpcClient: class {
    getManagerKey = getManagerKeyMock;
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("isAccountRevealedOnChain", () => {
  it("returns true when the manager key is a string", async () => {
    getManagerKeyMock.mockResolvedValue("BLpk1publickey");
    await expect(isAccountRevealedOnChain("tz4abc", MAINNET)).resolves.toBe(true);
    expect(getManagerKeyMock).toHaveBeenCalledWith("tz4abc");
  });

  it("returns true when the manager key is wrapped in key", async () => {
    getManagerKeyMock.mockResolvedValue({ key: "BLpk1publickey" });
    await expect(getManagerKey("tz4abc", MAINNET)).resolves.toBe("BLpk1publickey");
  });

  it("returns false when the account is not revealed", async () => {
    getManagerKeyMock.mockResolvedValue(null);
    await expect(isAccountRevealedOnChain("tz4abc", MAINNET)).resolves.toBe(false);
    await expect(getManagerKey("tz4abc", MAINNET)).resolves.toBeUndefined();
  });
});
