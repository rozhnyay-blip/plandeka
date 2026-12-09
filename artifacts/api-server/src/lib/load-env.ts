import fs from "node:fs";
import path from "node:path";

/**
 * Loads the root `.env` file when running outside Replit (e.g. self-hosted PC / VS Code).
 * Never overwrites already-set environment variables and never logs values.
 */
function loadRootEnv() {
  if (process.env.REPL_ID) return;

  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "..", "..", ".env"),
  ];

  const envFile = candidates.find((p) => fs.existsSync(p));
  if (!envFile) return;

  if (typeof process.loadEnvFile === "function") {
    try {
      process.loadEnvFile(envFile);
      return;
    } catch {
      // Fall back to minimal parser below
    }
  }

  try {
    const content = fs.readFileSync(envFile, "utf8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      if (!key || process.env[key] !== undefined) continue;
      let val = line.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
  } catch {
    // Ignore unreadable .env
  }
}

loadRootEnv();
