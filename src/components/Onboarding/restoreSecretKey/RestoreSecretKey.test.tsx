import { mockToast } from "@amami/state";
import {
  mockBlsEncryptedSecretKey,
  mockBlsEncryptedSecretKeyPassword,
  mockBlsSecretKey,
} from "@amami/tezos";

import { RestoreSecretKey } from "./RestoreSecretKey";
import { act, fireEvent, render, screen, userEvent, waitFor } from "../../../mocks/testUtils";

const ENCRYPTED_SECRET_KEY =
  "edesk1GXwWmGjXiLHBKxGBxwmNvG21vKBh6FBxc4CyJ8adQQE2avP5vBB57ZUZ93Anm7i4k8RmsHaPzVAvpnHkFF";
const UNENCRYPTED_SECRET_KEY =
  "edskRk1hRPhBCsGRDfqRBKDY5ecPKLfBhQDC4MvmWwa8i8dXUiGEyWJ7vUDjFo1k59PHfRrQKSEM9ieJNH3FbqrrDFg18ZZorh";

describe("<RestoreSecretKey />", () => {
  describe("validations", () => {
    it("requires the secret key", async () => {
      render(<RestoreSecretKey goToStep={() => { }} />);

      fireEvent.blur(screen.getByTestId("secret-key"));

      await waitFor(() => {
        expect(screen.getByText("Secret key is required")).toBeInTheDocument();
      });
    });

    it("requires the password when the secret key is encrypted", async () => {
      render(<RestoreSecretKey goToStep={() => { }} />);

      fireEvent.change(screen.getByTestId("secret-key"), {
        target: { value: "edesk..." },
      });
      await screen.findByTestId("password");

      fireEvent.blur(screen.getByTestId("password"));

      await waitFor(() => {
        expect(screen.getByText("Secret key password is required")).toBeInTheDocument();
      });
    });
  });

  describe("tz4 import notice", () => {
    it("appears only when the pasted secret key is BLS", () => {
      render(<RestoreSecretKey goToStep={() => { }} />);

      expect(screen.queryByTestId("tz4-import-notice")).not.toBeInTheDocument();

      fireEvent.change(screen.getByTestId("secret-key"), {
        target: { value: mockBlsSecretKey },
      });

      const notice = screen.getByTestId("tz4-import-notice");
      expect(notice).toHaveTextContent(
        "This is a tz4 (BLS) secret key. Amami can import and use it. To create a new tz4 address instead, use Generate tz4 address in Add Account."
      );
      expect(
        screen.getByRole("link", { name: "Learn more about tz4 addresses" })
      ).toHaveAttribute("href", "https://amami.jtez.xyz/tz4");
      expect(screen.queryByTestId("password")).not.toBeInTheDocument();

      fireEvent.change(screen.getByTestId("secret-key"), {
        target: { value: mockBlsEncryptedSecretKey },
      });
      expect(screen.getByTestId("tz4-import-notice")).toBeInTheDocument();
      expect(screen.getByTestId("password")).toBeInTheDocument();

      fireEvent.change(screen.getByTestId("secret-key"), {
        target: { value: UNENCRYPTED_SECRET_KEY },
      });
      expect(screen.queryByTestId("tz4-import-notice")).not.toBeInTheDocument();
      expect(screen.queryByTestId("password")).not.toBeInTheDocument();
    });
  });

  it("doesn't show the password field when the secret key is not encrypted", async () => {
    const user = userEvent.setup();
    render(<RestoreSecretKey goToStep={() => { }} />);

    expect(screen.queryByTestId("password")).not.toBeInTheDocument();

    await act(() => user.type(screen.getByTestId("secret-key"), "edsk..."));

    expect(screen.queryByTestId("password")).not.toBeInTheDocument();
  });

  it.each([
    {
      title: "encrypted secret key",
      password: "test",
      secretKey: ENCRYPTED_SECRET_KEY,
    },
    {
      title: "unencrypted secret key",
      secretKey: UNENCRYPTED_SECRET_KEY,
    },
  ])("goes to the name account step with $title", async ({ password, secretKey }) => {
    const user = userEvent.setup();
    const goToStepMock = vi.fn();
    render(<RestoreSecretKey goToStep={goToStepMock} />);

    await act(() => user.type(screen.getByTestId("secret-key"), `  \t ${secretKey} `));

    if (password) {
      await act(() => user.type(screen.getByTestId("password"), password));
    }

    await act(() => user.tab());
    await waitFor(() => expect(screen.getByTestId("restore-continue-button")).toBeEnabled());

    await act(() => user.click(screen.getByTestId("restore-continue-button")));

    expect(goToStepMock).toHaveBeenCalledWith({
      type: "nameAccount",
      account: {
        type: "secret_key",
        secretKey: UNENCRYPTED_SECRET_KEY,
      },
    });
  });

  it("goes to the name account step with BLS secret key", async () => {
    const user = userEvent.setup();
    const goToStepMock = vi.fn();
    const blsSecretKey =
      "BLsk2WEbCiuEMjfLtLHJRnd15qxBtKxDFFviMRHFYihisp4EC7Wf63";
    render(<RestoreSecretKey goToStep={goToStepMock} />);

    await act(() => user.type(screen.getByTestId("secret-key"), blsSecretKey));
    await act(() => user.tab());
    await waitFor(() => expect(screen.getByTestId("restore-continue-button")).toBeEnabled());
    await act(() => user.click(screen.getByTestId("restore-continue-button")));

    expect(goToStepMock).toHaveBeenCalledWith({
      type: "nameAccount",
      account: { type: "secret_key", secretKey: blsSecretKey },
    });
  });

  it("decrypts an encrypted BLesk key and goes to the name account step", async () => {
    const user = userEvent.setup();
    const goToStepMock = vi.fn();
    render(<RestoreSecretKey goToStep={goToStepMock} />);

    await act(() =>
      user.type(screen.getByTestId("secret-key"), mockBlsEncryptedSecretKey)
    );
    expect(screen.getByTestId("tz4-import-notice")).toBeInTheDocument();
    await act(() =>
      user.type(
        screen.getByTestId("password"),
        mockBlsEncryptedSecretKeyPassword
      )
    );
    await act(() => user.tab());
    await waitFor(() => expect(screen.getByTestId("restore-continue-button")).toBeEnabled());

    await act(() => user.click(screen.getByTestId("restore-continue-button")));

    await waitFor(() =>
      expect(goToStepMock).toHaveBeenCalledWith({
        type: "nameAccount",
        account: { type: "secret_key", secretKey: mockBlsSecretKey },
      })
    );
  });

  it("shows an error when the password is invalid", async () => {
    const user = userEvent.setup();
    render(<RestoreSecretKey goToStep={() => { }} />);

    await act(() => user.type(screen.getByTestId("secret-key"), ENCRYPTED_SECRET_KEY));

    await act(() => user.type(screen.getByTestId("password"), "wrong password"));

    await act(() => user.tab());
    await waitFor(() => expect(screen.getByTestId("restore-continue-button")).toBeEnabled());

    await act(() => user.click(screen.getByTestId("restore-continue-button")));

    expect(mockToast).toHaveBeenCalledWith({
      description: "Key-password pair is invalid",
      status: "error",
      isClosable: true,
    });
  });

  it("shows an error when the secret key is invalid", async () => {
    const user = userEvent.setup();
    render(<RestoreSecretKey goToStep={() => { }} />);

    await act(() => user.type(screen.getByTestId("secret-key"), UNENCRYPTED_SECRET_KEY + "asdasd"));

    await act(() => user.tab());
    await waitFor(() => expect(screen.getByTestId("restore-continue-button")).toBeEnabled());

    await act(() => user.click(screen.getByTestId("restore-continue-button")));

    expect(mockToast).toHaveBeenCalledWith({
      description: "Invalid secret key: checksum doesn't match",
      status: "error",
      isClosable: true,
    });
  });

  it("shows an error when the secret key is completely invalid", async () => {
    const user = userEvent.setup();
    render(<RestoreSecretKey goToStep={() => { }} />);

    await act(() => user.type(screen.getByTestId("secret-key"), "something invalid"));

    await act(() => user.tab());
    await waitFor(() => expect(screen.getByTestId("restore-continue-button")).toBeEnabled());

    await act(() => user.click(screen.getByTestId("restore-continue-button")));

    expect(mockToast).toHaveBeenCalledWith({
      description: "Invalid secret key: checksum doesn't match",
      status: "error",
      isClosable: true,
    });
  });
});
