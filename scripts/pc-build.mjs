import { spawnSync } from "node:child_process";

const isWin = process.platform === "win32";
const pnpm = isWin ? "pnpm.cmd" : "pnpm";

function run(label, args, extraEnv = {}) {
  console.log(`\n==> ${label}`);
  const result = spawnSync(pnpm, args, {
    stdio: "inherit",
    env: { ...process.env, ...extraEnv },
    shell: isWin,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run("Перевірка типів бібліотек", ["run", "typecheck:libs"]);
run("Збірка фронтенду PLANDEKA", ["--filter", "@workspace/tent-shop", "run", "build"], {
  BASE_PATH: process.env.BASE_PATH || "/",
  PORT: process.env.PORT || "3000",
});
run("Збірка API-сервера", ["--filter", "@workspace/api-server", "run", "build"], {
  NODE_ENV: "production",
});

console.log("\nГотово! Тепер запускайте сервер командою: pnpm run pc:start (або pm2 start ecosystem.config.cjs)");
