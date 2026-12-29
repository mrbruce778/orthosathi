import "fake-indexeddb/auto";
import test from "node:test";
import assert from "node:assert/strict";
import { blank, csv, english } from "../lib/data";
import { enqueue, flush } from "../lib/offline";
test("offline drafts survive network failure, remain isolated, sync once", async () => {
  const e = {
    ...blank("2026-01-03"),
    category: "=B2",
    amount: english("১,২০০"),
  };
  assert.equal(e.amount, "1200");
  assert.match(csv([e]), /'=B2/);
  await enqueue("A", [e]);
  await assert.rejects(
    flush("A", async () => {
      throw Error();
    }),
  );
  const ids: string[] = [];
  for (const owner of ["B", "A", "A"])
    await flush(owner, async (rows) => {
      assert.equal(owner, "A");
      ids.push(rows[0].id);
    });
  assert.deepEqual(ids, [e.id]);
});
