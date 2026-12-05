// Manual human-feel eval launcher (CUG). Not part of CI. Runs scripts/eval-human.ts through
// vite-node, so no new dependency. Flags pass through:
//   node scripts/eval-human.mjs --personas F01,M06 --gap=3 --tag=flash
import { spawnSync } from "node:child_process";

const r = spawnSync("npx", ["vite-node", "--config", "vitest.config.ts", "scripts/eval-human.ts", "--", ...process.argv.slice(2)], { stdio: "inherit", shell: true });
process.exit(r.status ?? 1);
