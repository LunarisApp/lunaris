import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import * as nodeModule from "node:module";
import { delimiter, dirname, join } from "node:path";

const require = nodeModule.createRequire(import.meta.url);
const currentPath = process.env.PATH ?? "";

function findNode() {
  if (!process.versions.bun && typeof nodeModule.registerHooks === "function") {
    return process.execPath;
  }

  // Bun's workspace runner can put its Node shim before the real Node binary.
  const name = process.platform === "win32" ? "node.exe" : "node";
  for (const directory of new Set(
    currentPath.split(delimiter).filter(Boolean)
  )) {
    const candidate = join(directory, name);
    if (!existsSync(candidate)) {
      continue;
    }
    const probe = spawnSync(candidate, [
      "-e",
      "if (process.versions.bun || typeof require('node:module').registerHooks !== 'function') process.exit(1)",
    ]);
    if (probe.status === 0) {
      return candidate;
    }
  }

  throw new Error(
    "Building Lunaris docs requires Node.js with module.registerHooks support (22.15+ or Node 24+)."
  );
}

const node = findNode();
const result = spawnSync(
  node,
  [require.resolve("next/dist/bin/next"), ...process.argv.slice(2)],
  {
    env: {
      ...process.env,
      NODE: node,
      PATH: `${dirname(node)}${delimiter}${currentPath}`,
    },
    stdio: "inherit",
  }
);

if (result.error) {
  throw result.error;
}
process.exitCode = result.status ?? 1;
