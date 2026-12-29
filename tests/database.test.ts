import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
test("migration isolates households under non-privileged runtime role", async () => {
  const db = new PGlite();
  const sql = readFileSync("backend/migrations/001.sql", "utf8");
  await db.exec(`
    CREATE ROLE anon;
    CREATE ROLE authenticated;
    CREATE ROLE service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
  `);
  await db.exec(sql);
  await db.exec(sql);
  const access = await db.query(`
    SELECT grantee FROM information_schema.role_table_grants
    WHERE grantee IN ('anon', 'authenticated', 'service_role')
    AND table_schema = 'public' AND table_name IN ('households', 'curriculum', 'events')
  `);
  assert.deepEqual(access.rows, []);
  await db.exec(
    "create role client; grant select,insert,update,delete on households to client; set role client; set app.subject='a'; insert into households values('a',0,'private'); set app.subject='b'",
  );
  assert.equal((await db.query("select * from households")).rows.length, 0);
  await assert.rejects(db.exec("insert into households values('c',0,'data')"));
  await db.close();
});
