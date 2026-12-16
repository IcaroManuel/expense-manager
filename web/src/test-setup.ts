import { vi } from 'vitest';

// jsdom does not implement layout observers used by CDK and Spartan.
vi.stubGlobal('ResizeObserver', class {
  observe() {}
  unobserve() {}
  disconnect() {}
});
