import { type ContractAddress, type ImplicitAddress, type SmartRollupAddress } from "./types";

const validSmartRollupAddresses = ["sr1Ghq66tYK9y3r8CC1Tf8i8m5nxh8nTvZEf"];

export const mockSmartRollupAddress = (index: number): SmartRollupAddress => ({
  type: "smart_rollup",
  pkh: validSmartRollupAddresses[index],
});

const validContractAddresses = [
  "KT1QuofAgnsWffHzLA7D78rxytJruGHDe7XG",
  "KT1CSKPf2jeLpMmrgKquN2bCjBTkAcAdRVDy",
  "KT1EctCuorV2NfVb1XTQgvzJ88MQtWP8cMMv",
  "KT1Ex8LrDbCrZuTgmWin8eEo7HFw74jAqTvz",
];

export const mockContractAddress = (index: number): ContractAddress => ({
  type: "contract",
  pkh: validContractAddresses[index],
});

const validMockPkhs = [
  "tz1gUNyn3hmnEWqkusWPzxRaon1cs7ndWh7h",
  "tz1UZFB9kGauB6F5c2gfJo4hVcvrD8MeJ3Vf",
  "tz1ikfEcj3LmsmxpcC1RMZNzBHbEmybCc43D",
  "tz1g7Vk9dxDALJUp4w1UTnC41ssvRa7Q4XyS",
  "tz1i9imTXjMAW5HP5g3wq55Pcr43tDz8c3VZ",
  "tz1PB7jN9GnNppn8hEbrherUAt4n3bv3wgNn",
  "tz1cuj9Cgi19KMRi83UuypS89kXM435qdhmy",
  "tz1Kt4P8BCaP93AEV4eA7gmpRryWt5hznjCP",
  "tz1cX93Q3KsiTADpCC4f12TBvAmS5tw7CW19",
  "tz1NEKxGEHsFufk87CVZcrqWu8o22qh46GK6",
  "tz1W2hEsS1mj7dHPZ6267eeM4HDWJoG3s13n",
];

export const mockImplicitAddress = (index: number): ImplicitAddress => {
  if (index >= validMockPkhs.length) {
    throw Error("index out of bound");
  }
  return { type: "implicit", pkh: validMockPkhs[index] };
};

export const mockPk = (index: number) =>
  `edpkuwYWCugiYG7nMnVUdopFmyc3sbMSiLqsJHTQgGtVhtSdLSw6H${index}`;

// Test-only BLS12-381 keypair. Never use it with real funds.
export const mockBlsSecretKey =
  "BLsk2WEbCiuEMjfLtLHJRnd15qxBtKxDFFviMRHFYihisp4EC7Wf63";
// `mockBlsSecretKey` encrypted with Octez/Taquito's BLesk format.
export const mockBlsEncryptedSecretKey =
  "BLesk1E4obwx5pFsAUFY5qnm9HX3ht8e2wQNoUYRBEbreJbTkRLKnrhJr3cqNLg63jmg3BmqF1p8EBfwqjinYLr5";
export const mockBlsEncryptedSecretKeyPassword = "test-bls-password";
export const mockBlsPublicKey =
  "BLpk1oAXWjMgcaMvdmkD5ZSAPQ7F8Qw9VKpZFr1csE3peu3ejfgKAj8ddkFHc2c4YgVja1TTm6dZ";
export const mockBlsPublicKeyHash = "tz4YAJEMMDGbh7S4NHFzDwGoWdfDuQWweWPc";
export const mockBlsProof =
  "BLsigAsGidVefXZLsprDeoBReuEnm9EUboZmDoV4oSQenqHHFtUAq6wd6UnJhmbehxQE35rsj3GK93hWdPmui4brnbcwaXzqH8jJNf5QkUfY2CVhYcgVoBzMX1ZrX64dXF1zxG3x6JZyAW";
export const mockBlsAddress = (): ImplicitAddress => ({
  type: "implicit",
  pkh: mockBlsPublicKeyHash,
});

// Second test-only BLS12-381 keypair for multi-participant tests.
export const mockBlsSecretKeyB =
  "BLsk1irRZhCKxES7CXy2R9UQ9FqzzqyoUz4f8hVBp3QEycdanUC5fR";
export const mockBlsPublicKeyB =
  "BLpk1vVJ1rfccS2s6uZEruNRiTgJs1BR11YGM9d3GP5Thgom2HEtTnZJLJbUKCzBubwCBLtZAWkz";
export const mockBlsPublicKeyHashB = "tz4H1kuMqKwccq1Zorj9gtc5C7q9Mssjsu4W";
export const mockBlsProofB =
  "BLsigAxQnBCu4DARWrHEQVCdmLeJAT32vcrQomWg4qBamqF7WCh4Js44i5zcjBe61EzZVzgzD1TS6yonsiSNkioduZ3C62Bt6rGzy2UGAa78EsN4qp39nLuXQS7PnsKhgVfEjUWP3jmJ8o";
export const mockBlsAddressB = (): ImplicitAddress => ({
  type: "implicit",
  pkh: mockBlsPublicKeyHashB,
});

// Third test-only BLS12-381 keypair for multi-participant tests.
export const mockBlsSecretKeyC =
  "BLsk1XEUERubXRJiWfwe6EHQPGMhzdKNTvCetskZpLdXpPCNELZNwf";
export const mockBlsPublicKeyC =
  "BLpk1o2VQpChoXrUpG9kY1GBZ2mVdpcysVwZqq53qaBKi4BWarw3F8tcHyHTVguPPVgWf5tPTn94";
export const mockBlsPublicKeyHashC = "tz4RdKS87Zo5eT4G4zvBXv7jst253x3ey14C";
export const mockBlsProofC =
  "BLsigBkgLwLzdMpfQTFFKuauXiQeQ7oRtmwYHnhwEoiQpkdCALRmeDiXyZJKaqBNXiYXXicvZp6KmNxZg5WdWtdckMt9NPJ64tXE47aVRfjzzDRFyGQEWihWXxJQGzMiaPvLitaYiddM6N";
export const mockBlsAddressC = (): ImplicitAddress => ({
  type: "implicit",
  pkh: mockBlsPublicKeyHashC,
});
