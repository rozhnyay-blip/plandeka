import { defineConfig } from "drizzle-kit";
import fs from "node:fs";
import path from "node:path";

if (!process.env.DATABASE_URL) {
  const rootEnv = path.resolve(__dirname, "../../.env");
  if (fs.existsSync(rootEnv) && typeof process.loadEnvFile === "function") {
    try {
      process.loadEnvFile(rootEnv);
    } catch {
      // Ignore and let the check below report missing DATABASE_URL
    }
  }
}

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

export default defineConfig({
  schema: path.join(__dirname, "./src/schema/index.ts"),
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
