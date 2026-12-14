import fs from "node:fs/promises";
import path from "node:path";
import { withEmbeddedPostgres, labcoreRoot } from "./embedded.mjs";

const root = labcoreRoot();
const migrationsDir = path.join(root, "supabase", "migrations");
const testsDir = path.join(root, "supabase", "tests-plain");
const shimPath = path.join(root, "scripts", "db", "pg-shim.sql");
const seedPath = path.join(root, "supabase", "seed.sql");

await withEmbeddedPostgres(async (client) => {
  await client.query(await fs.readFile(shimPath, "utf8"));

  const migrationFiles = (await fs.readdir(migrationsDir))
    .filter((name) => name.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b));
  for (const file of migrationFiles) {
    await client.query(await fs.readFile(path.join(migrationsDir, file), "utf8"));
  }
  await client.query(await fs.readFile(seedPath, "utf8"));

  let testFiles = [];
  try {
    testFiles = (await fs.readdir(testsDir)).filter((name) => name.endsWith(".sql")).sort();
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }

  for (const file of testFiles) {
    await client.query(await fs.readFile(path.join(testsDir, file), "utf8"));
  }

  const verifyPath = path.join(root, "supabase", "RUN-IN-SQL-EDITOR", "99_VERIFY.sql");
  const verification = await client.query(await fs.readFile(verifyPath, "utf8"));
  const allOk = verification.rows.find((row) => row.check_name === "ALL_OK");
  if (!allOk?.ok) {
    throw new Error("FAIL: 99_VERIFY.sql did not return ALL_OK=true");
  }
});

console.log("PASS npm test: embedded PostgreSQL migrations, seed, and plain-SQL assertions");
