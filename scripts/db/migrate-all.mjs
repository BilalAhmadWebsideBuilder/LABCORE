import fs from "node:fs/promises";
import path from "node:path";
import { withEmbeddedPostgres, labcoreRoot } from "./embedded.mjs";

const root = labcoreRoot();
const migrationsDir = path.join(root, "supabase", "migrations");
const shimPath = path.join(root, "scripts", "db", "pg-shim.sql");

await withEmbeddedPostgres(async (client) => {
  await client.query(await fs.readFile(shimPath, "utf8"));

  const files = (await fs.readdir(migrationsDir))
    .filter((name) => name.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b));

  for (const file of files) {
    const sql = await fs.readFile(path.join(migrationsDir, file), "utf8");
    try {
      await client.query(sql);
      console.log(`PASS migration ${file}`);
    } catch (error) {
      console.error(`FAIL migration ${file}`);
      console.error(error?.message ?? error);
      if (error?.where) console.error(error.where);
      throw error;
    }
  }

  const seedPath = path.join(root, "supabase", "seed.sql");
  try {
    await client.query(await fs.readFile(seedPath, "utf8"));
    console.log("PASS seed.sql");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
});
