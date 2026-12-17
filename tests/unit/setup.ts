import { vi } from "vitest";

// The explicit L5/L6 samples are generated data (scripts/gen-explicit-samples.ts). Prompt tests run
// without them so their snapshots stay put; explicitSamples.test.ts checks the real file.
vi.mock("@/personas/explicit-samples.json", () => ({ default: {} }));
