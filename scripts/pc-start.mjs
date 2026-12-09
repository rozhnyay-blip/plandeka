import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const distEntry = path.resolve(process.cwd(), "artifacts/api-server/dist/index.mjs");
const publicIndex = path.resolve(process.cwd(), "artifacts/tent-shop/dist/public/index.html");

if (!fs.existsSync(distEntry) || !fs.existsSync(publicIndex)) {
  console.error("Спочатку виконайте збірку проєкту: pnpm run pc:build");
  process.exit(1);
}

const child = spawn(process.execPath, ["--enable-source-maps", distEntry], {
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: "production",
    SERVE_STATIC: "true",
    PORT: process.env.PORT || "3000",
  },
});

child.on("exit", (code) => process.exit(code ?? 0));
