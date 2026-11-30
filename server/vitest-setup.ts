/**
 * Vitest global setup — mock packages that have broken pnpm symlinks
 * (jws is a transitive dependency of jsonwebtoken and web-push that fails
 * to resolve in the test environment due to pnpm hoisting issues).
 */
import { vi } from "vitest";

// Keep tests deterministic while allowing real CI or local values to take precedence.
process.env.VAPID_PUBLIC_KEY ??= "B".repeat(87);
process.env.VAPID_PRIVATE_KEY ??= "C".repeat(43);

// Mock jsonwebtoken so walletService.ts can be imported in tests
vi.mock("jsonwebtoken", () => ({
  default: {
    sign: vi.fn(() => "mock-token"),
    verify: vi.fn(() => ({ sub: "mock-user" })),
    decode: vi.fn(() => ({ sub: "mock-user" })),
  },
  sign: vi.fn(() => "mock-token"),
  verify: vi.fn(() => ({ sub: "mock-user" })),
  decode: vi.fn(() => ({ sub: "mock-user" })),
}));

// Mock web-push so pushService.ts can be imported in tests
vi.mock("web-push", () => ({
  default: {
    setVapidDetails: vi.fn(),
    sendNotification: vi.fn(() => Promise.resolve({ statusCode: 201 })),
    generateVAPIDKeys: vi.fn(() => ({
      publicKey: "mock-public-key",
      privateKey: "mock-private-key",
    })),
  },
  setVapidDetails: vi.fn(),
  sendNotification: vi.fn(() => Promise.resolve({ statusCode: 201 })),
  generateVAPIDKeys: vi.fn(() => ({
    publicKey: "mock-public-key",
    privateKey: "mock-private-key",
  })),
}));

// Mock twilio so smsService.ts can be imported in tests
vi.mock("twilio", () => ({
  default: vi.fn(() => ({
    messages: {
      create: vi.fn(() => Promise.resolve({ sid: "mock-sid" })),
    },
  })),
}));
