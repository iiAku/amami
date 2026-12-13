import { getBakerParametersAtCycle, getBakerStory } from "./fetch";

const story = {
  address: "tz1baker",
  delegationFee: [
    { cycle: 10, value: 0.05 },
    { cycle: 0, value: 1 },
  ],
  delegationMinBalance: [
    { cycle: 5, value: 100 },
    { cycle: 0, value: 0 },
  ],
  stakingFee: [
    { cycle: 8, value: 0.1 },
    { cycle: 0, value: 1 },
  ],
};

describe("getBakerStory", () => {
  it("fetches the story of the baker", async () => {
    vi.mocked(global.fetch).mockResolvedValue({
      json: () => Promise.resolve(story),
      ok: true,
    } as Response);

    await expect(getBakerStory("tz1baker")).resolves.toEqual(story);
    expect(global.fetch).toHaveBeenCalledWith("https://api.baking-bad.org/v3/story/tz1baker");
  });

  it("returns null when the baker is not registered", async () => {
    vi.mocked(global.fetch).mockResolvedValue({ ok: false } as Response);

    await expect(getBakerStory("tz1baker")).resolves.toBeNull();
  });
});

describe("getBakerParametersAtCycle", () => {
  it("returns the values in effect at the cycle", () => {
    expect(getBakerParametersAtCycle(story, 10)).toEqual({
      delegationFee: 0.05,
      minDelegation: 100,
      stakingFee: 0.1,
    });
    expect(getBakerParametersAtCycle(story, 7)).toEqual({
      delegationFee: 1,
      minDelegation: 100,
      stakingFee: 1,
    });
    expect(getBakerParametersAtCycle(story, 3)).toEqual({
      delegationFee: 1,
      minDelegation: 0,
      stakingFee: 1,
    });
  });

  it("falls back to the tzkt.io defaults without a story", () => {
    expect(getBakerParametersAtCycle(null, 100)).toEqual({
      delegationFee: 1,
      minDelegation: 0,
      stakingFee: 1,
    });
  });
});
