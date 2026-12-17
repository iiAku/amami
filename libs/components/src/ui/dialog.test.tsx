import { useState } from "react";

import { Dialog, Drawer, Portal, useDialogCloseGuard, useTopLayerElement } from ".";
import { act, fireEvent, render, screen } from "../testUtils";

type OpenChangeHandler = (details: { open: boolean }) => void;

const renderDialog = (
  onOpenChange: OpenChangeHandler,
  closeOnInteractOutside?: boolean
) =>
  render(
    <Dialog.Root
      closeOnInteractOutside={closeOnInteractOutside}
      onOpenChange={onOpenChange}
      open
      placement="center"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner data-testid="dialog-positioner">
          <Dialog.Content>
            <Dialog.Body>dialog content</Dialog.Body>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );

const renderDrawer = (onOpenChange: OpenChangeHandler, closeOnInteractOutside?: boolean) =>
  render(
    <Drawer.Root
      closeOnInteractOutside={closeOnInteractOutside}
      onOpenChange={onOpenChange}
      open
      placement="end"
    >
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner data-testid="drawer-positioner">
          <Drawer.Content>
            <Drawer.Body>drawer content</Drawer.Body>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  );

describe("Dialog", () => {
  it("uses the requested width while keeping the panel within the viewport", () => {
    render(
      <Dialog.Root open size="xl">
        <Portal>
          <Dialog.Positioner data-testid="viewport-bounded-positioner">
            <Dialog.Content data-testid="wide-dialog-content">dialog content</Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    );

    const dialog = document.querySelector("dialog");
    const positioner = screen.getByTestId("viewport-bounded-positioner");
    const content = screen.getByTestId("wide-dialog-content");

    expect(content).toHaveAttribute("data-size", "xl");
    expect(content).toHaveClass("max-inline-256");
    expect(content).toHaveClass("max-block-[calc(100dvh-2rem)]");
    expect(positioner).toHaveClass("overflow-y-auto");
    expect(dialog).toHaveClass("max-block-[calc(100dvh-2rem)]");
    expect(dialog).toHaveClass("max-inline-[calc(100dvw-2rem)]");
  });

  it("lets content override the root dialog size", () => {
    render(
      <Dialog.Root open size="lg">
        <Portal>
          <Dialog.Positioner>
            <Dialog.Content data-testid="md-dialog-content" size="md">
              dialog content
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    );

    const content = screen.getByTestId("md-dialog-content");

    expect(content).toHaveAttribute("data-size", "md");
    expect(content).toHaveClass("max-inline-160");
    expect(content).not.toHaveClass("max-inline-208");
  });

  it("closes when clicking outside its content", () => {
    const onOpenChange = vi.fn();
    renderDialog(onOpenChange);

    fireEvent.click(screen.getByTestId("dialog-positioner"));

    expect(onOpenChange).toHaveBeenCalledWith({ open: false });
  });

  it("doesn't close when clicking outside its content if closeOnInteractOutside is false", () => {
    const onOpenChange = vi.fn();
    renderDialog(onOpenChange, false);

    fireEvent.click(screen.getByTestId("dialog-positioner"));

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("doesn't close when clicking inside its content", () => {
    const onOpenChange = vi.fn();
    renderDialog(onOpenChange);

    fireEvent.click(screen.getByText("dialog content"));

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("doesn't close while close is blocked", () => {
    const onOpenChange = vi.fn();

    const CloseGuardProbe = () => {
      const setCloseBlocked = useDialogCloseGuard();

      return (
        <>
          <button onClick={() => setCloseBlocked(true)}>block</button>
          <button onClick={() => setCloseBlocked(false)}>unblock</button>
          <Dialog.CloseTrigger aria-label="Close" />
        </>
      );
    };

    render(
      <Dialog.Root onOpenChange={onOpenChange} open>
        <Portal>
          <Dialog.Positioner data-testid="guarded-dialog-positioner">
            <Dialog.Content>
              <CloseGuardProbe />
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    );

    fireEvent.click(screen.getByText("block"));
    fireEvent.click(screen.getByLabelText("Close"));
    fireEvent.click(screen.getByTestId("guarded-dialog-positioner"));

    expect(onOpenChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("unblock"));
    fireEvent.click(screen.getByLabelText("Close"));

    expect(onOpenChange).toHaveBeenCalledWith({ open: false });
  });

  it("registers itself as the top-layer element while open", () => {
    const TopLayerProbe = () => {
      const topLayerElement = useTopLayerElement();

      return <div data-testid="top-layer">{topLayerElement?.tagName ?? "none"}</div>;
    };

    render(
      <Dialog.Root open>
        <TopLayerProbe />
      </Dialog.Root>
    );

    expect(screen.getByTestId("top-layer")).toHaveTextContent("DIALOG");
  });
});

describe("Dialog resize animation", () => {
  const originalAnimateDescriptor = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "animate"
  );

  afterEach(() => {
    vi.unstubAllGlobals();
    delete document.documentElement.dataset.motion;

    if (originalAnimateDescriptor) {
      Object.defineProperty(HTMLElement.prototype, "animate", originalAnimateDescriptor);
    } else {
      Reflect.deleteProperty(HTMLElement.prototype, "animate");
    }
  });

  const setupResizableDialog = () => {
    let notifyResize: (() => void) | undefined;

    class MockResizeObserver implements ResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        notifyResize = () => callback([], this);
      }

      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }

    vi.stubGlobal("ResizeObserver", MockResizeObserver);
    const animation = {
      cancel: vi.fn(),
      oncancel: null,
      onfinish: null,
    } as unknown as Animation;
    const animate = vi.fn().mockReturnValue(animation);
    Object.defineProperty(HTMLElement.prototype, "animate", {
      configurable: true,
      value: animate,
    });

    render(
      <Dialog.Root open>
        <Portal>
          <Dialog.Positioner>
            <Dialog.Content data-testid="resizable-dialog-content">
              content
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    );
    const content = screen.getByTestId("resizable-dialog-content");
    let size = { width: 300, height: 200 };
    Object.defineProperty(content, "getBoundingClientRect", {
      configurable: true,
      value: () => ({
        bottom: size.height,
        height: size.height,
        left: 0,
        right: size.width,
        top: 0,
        width: size.width,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }),
    });

    return {
      animate,
      animation,
      content,
      resize: () => notifyResize?.(),
      setSize: (nextSize: typeof size) => {
        size = nextSize;
      },
    };
  };

  it("animates content size changes when motion is enabled", () => {
    document.documentElement.dataset.motion = "full";
    const { animate, animation, content, resize, setSize } = setupResizableDialog();

    act(resize);
    setSize({ width: 220, height: 140 });
    act(resize);

    expect(animate).toHaveBeenCalledWith(
      [
        { width: "300px", height: "200px" },
        { width: "220px", height: "140px" },
      ],
      { duration: 200, easing: "ease-out" }
    );
    expect(content.style.overflowY).toBe("hidden");

    act(() => animation.onfinish?.(new Event("finish") as AnimationPlaybackEvent));

    expect(content.style.overflowY).toBe("");
  });

  it("leaves size changes to running child animations and hides overflow meanwhile", async () => {
    document.documentElement.dataset.motion = "full";
    const { animate, content, resize, setSize } = setupResizableDialog();
    let finishAnimation!: () => void;
    const childAnimation = {
      finished: new Promise<void>(resolve => {
        finishAnimation = resolve;
      }),
      playState: "running",
    } as unknown as Animation;
    Object.defineProperty(content, "getAnimations", {
      configurable: true,
      value: () => [childAnimation],
    });

    act(resize);
    setSize({ width: 220, height: 140 });
    act(resize);

    expect(animate).not.toHaveBeenCalled();
    expect(content.style.overflowY).toBe("hidden");

    Object.defineProperty(content, "getAnimations", {
      configurable: true,
      value: () => [],
    });
    await act(async () => {
      finishAnimation();
      await Promise.resolve();
    });

    expect(content.style.overflowY).toBe("");

    act(resize);

    expect(animate).not.toHaveBeenCalled();
  });

  it("does not animate content size changes when motion is reduced", () => {
    document.documentElement.dataset.motion = "reduced";
    const { animate, resize, setSize } = setupResizableDialog();

    act(resize);
    setSize({ width: 220, height: 140 });
    act(resize);

    expect(animate).not.toHaveBeenCalled();
  });
});

const ControlledDialog = () => {
  const [open, setOpen] = useState(true);

  return (
    <Dialog.Root onOpenChange={({ open }) => setOpen(open)} open={open}>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner data-testid="closing-dialog-positioner">
          <Dialog.Content>
            <Dialog.Body>closing dialog content</Dialog.Body>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
};

describe("Dialog closing animation", () => {
  beforeEach(() => {
    document.documentElement.dataset.motion = "full";
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    delete document.documentElement.dataset.motion;
  });

  it("keeps the content mounted until the exit animation finishes", () => {
    render(<ControlledDialog />);
    const dialog = document.querySelector("dialog") as HTMLDialogElement;

    expect(dialog.open).toBe(true);
    expect(screen.getByText("closing dialog content")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("closing-dialog-positioner"));

    expect(dialog.open).toBe(true);
    expect(dialog).toHaveAttribute("data-state", "closing");
    expect(screen.getByText("closing dialog content")).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(140));

    expect(dialog.open).toBe(false);
    expect(screen.queryByText("closing dialog content")).not.toBeInTheDocument();
  });

  it("closes immediately when animations are disabled", () => {
    document.documentElement.dataset.motion = "reduced";
    render(<ControlledDialog />);
    const dialog = document.querySelector("dialog") as HTMLDialogElement;

    fireEvent.click(screen.getByTestId("closing-dialog-positioner"));

    expect(dialog.open).toBe(false);
    expect(screen.queryByText("closing dialog content")).not.toBeInTheDocument();
  });
});

describe("Drawer", () => {
  it("closes when clicking outside its content", () => {
    const onOpenChange = vi.fn();
    renderDrawer(onOpenChange);

    fireEvent.click(screen.getByTestId("drawer-positioner"));

    expect(onOpenChange).toHaveBeenCalledWith({ open: false });
  });

  it("doesn't close when clicking outside its content if closeOnInteractOutside is false", () => {
    const onOpenChange = vi.fn();
    renderDrawer(onOpenChange, false);

    fireEvent.click(screen.getByTestId("drawer-positioner"));

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("doesn't close when clicking inside its content", () => {
    const onOpenChange = vi.fn();
    renderDrawer(onOpenChange);

    fireEvent.click(screen.getByText("drawer content"));

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
