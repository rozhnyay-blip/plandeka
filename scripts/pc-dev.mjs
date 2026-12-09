import { spawn } from "node:child_process";

const isWin = process.platform === "win32";
const pnpm = isWin ? "pnpm.cmd" : "pnpm";
const apiPort = process.env.API_PORT || "8080";
const webPort = process.env.WEB_PORT || "5173";

console.log(`Запуск у режимі розробки:`);
console.log(`  Сайт (Vite): http://localhost:${webPort}`);
console.log(`  API-сервер:  http://localhost:${apiPort}`);

const api = spawn(pnpm, ["--filter", "@workspace/api-server", "run", "dev"], {
  stdio: "inherit",
  shell: isWin,
  env: { ...process.env, PORT: apiPort, NODE_ENV: "development" },
});

const web = spawn(pnpm, ["--filter", "@workspace/tent-shop", "run", "dev"], {
  stdio: "inherit",
  shell: isWin,
  env: { ...process.env, PORT: webPort, BASE_PATH: "/", API_PORT: apiPort },
});

const shutdown = () => {
  api.kill();
  web.kill();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
api.on("exit", (code) => {
  if (code) console.error(`API-сервер зупинився з кодом ${code}`);
});
web.on("exit", (code) => {
  if (code) console.error(`Фронтенд зупинився з кодом ${code}`);
});
