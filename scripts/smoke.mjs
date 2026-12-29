// End-to-end demo verification through the Next.js proxy, with a fresh synthetic subject.
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const root = "http://127.0.0.1:3000/api/";
const owner = randomUUID();
async function request(path, body, method, subject = owner) {
  const res = await fetch(root + path, {
    method: method ?? (body ? "POST" : "GET"),
    headers: {
      Authorization: "Bearer " + subject,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  assert.equal(res.status, 200, path);
  return res.json();
}
assert.equal((await request("health")).demo, true, "Only run against the demo");
const second = randomUUID();
try {
  const v = await request("state");
  assert.ok(v.demo);
  const parsed = await request("extract", {
    text: "আজকে ১২০০ টাকা আয় করেছি, বাজারে ৪০০ টাকা আর যাতায়াতে ১০০ টাকা খরচ করেছি।",
    lang: "bn",
  });
  assert.deepEqual(
    parsed.entries.map((e) => e.amount),
    ["1200", "400", "100"],
  );
  assert.equal((await request("state")).revision, v.revision);
  const entries = parsed.entries.map((row) => ({ ...row, id: randomUUID() }));
  for (let n = 0; n < 2; n++)
    assert.equal((await request("sync", { entries })).revision, v.revision + 1);
  const saved = await request("state");
  assert.equal(saved.state.entries.length, v.state.entries.length + 3);
  assert.equal(
    (await request("state", undefined, "GET", second)).state.entries.length,
    v.state.entries.length,
  );
  const q = { text: "আমার পরবর্তী কিস্তির জন্য কত টাকা প্রয়োজন?", lang: "bn" };
  assert.equal((await request("ask", q)).status, "NEEDS_MORE_INFORMATION");
  saved.state.profile.share = true;
  await request(
    "state",
    { revision: saved.revision, state: saved.state },
    "PUT",
  );
  const reply = await request("ask", q);
  if (v.ai) {
    assert.equal(reply.mode, "Gemini");
    assert.equal(reply.status, "SUPPORTED");
    assert.ok(reply.facts.due);
    assert.ok(reply.message);
  } else {
    assert.equal(reply.mode, "demo");
    assert.ok((await request("ask", { ...q, lesson: 7 })).message);
  }
  for (const period of ["weekly", "daily", "yearly", "monthly"])
    assert.ok((await request("state?period=" + period)).report.chart.length);
  assert.equal(
    (await request("practice", { choices: Array(30).fill(0) })).day,
    30,
  );
  assert.equal(
    (
      await request("compare", {
        amount: "1000",
        budget: "500",
        rate: "1",
        count: 10,
      })
    ).flat.payment,
    "110.00",
  );
  console.log(
    "Passed: proxy, extraction, confirmation boundary, idempotency, isolation, policy, period views, simulation and comparison.",
  );
} finally {
  await request("account", undefined, "DELETE");
  await request("account", undefined, "DELETE", second);
}
