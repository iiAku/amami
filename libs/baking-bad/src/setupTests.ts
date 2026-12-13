Object.defineProperties(global, {
  fetch: { value: vi.fn(), writable: true },
});
