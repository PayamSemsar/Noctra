// Vitest setup — mock server-only and other Next.js server modules.
import { vi } from "vitest";

// Mock the "server-only" package — it throws in non-server contexts,
// but Vitest runs in Node which is fine for testing server logic.
vi.mock("server-only", () => ({}));

// Mock next/headers (cookies) — not available in Vitest.
vi.mock("next/headers", () => ({
  cookies: () => Promise.resolve({
    get: () => undefined,
    set: () => {},
    delete: () => {},
  }),
}));
