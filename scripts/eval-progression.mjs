// Manual trust progression eval (L1 to L6). Not part of CI. Runs scripts/eval-progression.ts
// through vite-node, so no new dependency. Flags pass through:
//   node scripts/eval-progression.mjs --parts=sim
//   node scripts/eval-progression.mjs --parts=journey,quality --persona=F01 --personas=F01,M06
import { spawnSync } from "node:child_process";

const r = spawnSync("npx", ["vite-node", "--config", "vitest.config.ts", "scripts/eval-progression.ts", "--", ...process.argv.slice(2)], { stdio: "inherit", shell: true });
process.exit(r.status ?? 1);
