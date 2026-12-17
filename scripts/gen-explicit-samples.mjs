// Drafts the explicit L5/L6 style samples with the chat model. Not part of CI. Runs scripts/gen-explicit-samples.ts
// through vite-node, so no new dependency. Flags pass through:
//   node scripts/gen-explicit-samples.mjs --personas=F01
import { spawnSync } from "node:child_process";

const r = spawnSync("npx", ["vite-node", "--config", "vitest.config.ts", "scripts/gen-explicit-samples.ts", "--", ...process.argv.slice(2)], { stdio: "inherit", shell: true });
process.exit(r.status ?? 1);
