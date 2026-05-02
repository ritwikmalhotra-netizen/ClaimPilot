import { spawnSync } from "node:child_process";
import path from "node:path";

const databaseUrl = process.env.DATABASE_URL ?? "";
const isPostgres = databaseUrl.startsWith("postgres://") || databaseUrl.startsWith("postgresql://");
const prismaCli = path.join("node_modules", "prisma", "build", "index.js");
const args = ["generate"];

if (isPostgres) {
  args.push("--schema", "prisma/schema.postgres.prisma");
}

const result = spawnSync(process.execPath, [prismaCli, ...args], {
  stdio: "inherit"
});

process.exit(result.status ?? 1);
