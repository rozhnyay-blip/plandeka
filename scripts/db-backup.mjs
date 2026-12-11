// Database backup: `pnpm run db:backup` (manual) or the `plandeka-backup` PM2
// app (daily, see ecosystem.config.cjs).
//
// Settings (all optional, in .env):
//   PG_DUMP          full path to pg_dump if it is not on PATH
//   BACKUP_KEEP      how many newest backups to keep (default 30)
//   BACKUP_COPY_DIR  second folder for a copy of every backup — another disk or
//                    a cloud-synced folder, so a dead disk doesn't take the
//                    backups with it
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootEnv = path.resolve(process.cwd(), ".env");
if (fs.existsSync(rootEnv) && typeof process.loadEnvFile === "function") {
  try {
    // Does not override variables that are already set.
    process.loadEnvFile(rootEnv);
  } catch {
    // ignore
  }
}

const log = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);
const fail = (msg) => {
  console.error(`[${new Date().toISOString()}] ПОМИЛКА: ${msg}`);
  process.exit(1);
};

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) fail("Не знайдено DATABASE_URL (перевірте файл .env).");

/** pg_dump from PG_DUMP, PATH, or the usual Windows install folders. */
function findPgDump() {
  if (process.env.PG_DUMP) return process.env.PG_DUMP;
  const probe = spawnSync("pg_dump", ["--version"], { stdio: "ignore" });
  if (!probe.error && probe.status === 0) return "pg_dump";
  if (process.platform !== "win32") return null;
  const roots = ["C:\\Program Files\\PostgreSQL", "D:\\Program Files\\PostgreSQL"];
  const candidates = ["D:\\PostgreSQL\\bin\\pg_dump.exe", "C:\\PostgreSQL\\bin\\pg_dump.exe"];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    // Newest major version first.
    for (const v of fs.readdirSync(root).sort((a, b) => Number(b) - Number(a))) {
      candidates.push(path.join(root, v, "bin", "pg_dump.exe"));
    }
  }
  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

const pgDump = findPgDump();
if (!pgDump) fail("Не знайдено pg_dump. Додайте PostgreSQL у PATH або вкажіть PG_DUMP у .env.");

const backupsDir = path.resolve(process.cwd(), "backups");
fs.mkdirSync(backupsDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const outFile = path.join(backupsDir, `plandeka-${stamp}.sql`);
const tmpFile = `${outFile}.partial`;

const result = spawnSync(pgDump, ["--no-owner", "--no-acl", "-f", tmpFile, dbUrl], {
  stdio: "inherit",
});
if (result.error) fail(`Не вдалося запустити pg_dump (${pgDump}): ${result.error.message}`);
if (result.status !== 0) {
  fs.rmSync(tmpFile, { force: true });
  fail(`pg_dump завершився з кодом ${result.status}.`);
}

// A dump that is empty or cut short is worse than none: it looks like a backup.
const dump = fs.readFileSync(tmpFile, "utf8");
if (!dump.includes("PostgreSQL database dump complete")) {
  fs.rmSync(tmpFile, { force: true });
  fail("Копія неповна (немає позначки завершення pg_dump) — видалено.");
}
fs.renameSync(tmpFile, outFile);
const sizeKb = Math.round(fs.statSync(outFile).size / 1024);
log(`Резервну копію бази збережено: ${outFile} (${sizeKb} КБ)`);

function prune(dir) {
  const keep = Math.max(1, Number(process.env.BACKUP_KEEP) || 30);
  const files = fs
    .readdirSync(dir)
    .filter((f) => /^plandeka-.*\.sql$/.test(f))
    .sort()
    .reverse();
  for (const f of files.slice(keep)) fs.rmSync(path.join(dir, f), { force: true });
  if (files.length > keep) log(`Видалено старих копій у ${dir}: ${files.length - keep}`);
}
prune(backupsDir);

const copyDir = process.env.BACKUP_COPY_DIR?.trim();
if (copyDir) {
  try {
    fs.mkdirSync(copyDir, { recursive: true });
    fs.copyFileSync(outFile, path.join(copyDir, path.basename(outFile)));
    log(`Копію продубльовано в: ${copyDir}`);
    prune(copyDir);
  } catch (err) {
    fail(`Не вдалося скопіювати в BACKUP_COPY_DIR (${copyDir}): ${err.message}`);
  }
}
