import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootEnv = path.resolve(process.cwd(), ".env");
if (!process.env.DATABASE_URL && fs.existsSync(rootEnv) && typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(rootEnv);
  } catch {
    // ignore
  }
}

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error("Не знайдено DATABASE_URL (перевірте файл .env).");
  process.exit(1);
}

const backupsDir = path.resolve(process.cwd(), "backups");
fs.mkdirSync(backupsDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const outFile = path.join(backupsDir, `plandeka-${stamp}.sql`);

const result = spawnSync("pg_dump", ["--no-owner", "--no-acl", "-f", outFile, dbUrl], {
  stdio: "inherit",
});

if (result.error) {
  console.error("Не вдалося запустити pg_dump. Переконайтеся, що PostgreSQL додано в PATH.");
  process.exit(1);
}
if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

console.log(`Резервну копію бази збережено: ${outFile}`);
