import EmbeddedPostgres from "embedded-postgres";
import pg from "pg";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const dataDir = path.join(root, ".tmp", "pg");
const port = 54329;

export function labcoreRoot() {
  return root;
}

export async function withEmbeddedPostgres(operation) {
  await fs.mkdir(path.dirname(dataDir), { recursive: true });
  const pgServer = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: "postgres",
    password: "postgres",
    port,
    persistent: true,
    autoRehydrateSymlinks: true,
    onLog: () => {},
    onError: () => {},
  });

  let initialised = false;
  try {
    await fs.access(path.join(dataDir, "PG_VERSION"));
    initialised = true;
  } catch {}
  if (!initialised) await pgServer.initialise();
  await pgServer.start();
  try {
    await pgServer.dropDatabase("labcore");
  } catch {}
  await pgServer.createDatabase("labcore");

  const client = new pg.Client({
    host: "127.0.0.1",
    port,
    user: "postgres",
    password: "postgres",
    database: "labcore",
  });

  try {
    await client.connect();
    await operation(client, pgServer);
  } finally {
    await client.end();
    await pgServer.stop();
  }
}
