import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";
import { openDatabase } from "./database.js";
import { changesBetween } from "../src/workspace.js";

// Only runs against the project-specific, loopback Docker service.
// Isolate each run from both the live portal and other test runs.
test("shared workspace writes are atomic, durable, retryable, and revision checked", async (t) => {
  const name = "chess_portal_test_" + randomUUID().replaceAll("-", "");
  const url = new URL(process.env.MONGODB_URI);
  assert.equal(url.host, "127.0.0.1:27028");
  url.username = "root";
  url.password = process.env.MONGO_ROOT_PASSWORD;
  url.searchParams.set("authSource", "admin");
  url.pathname = "/" + name;
  const admin = new MongoClient(url.toString());
  const password = randomUUID();
  await admin
    .db(name)
    .command({
      createUser: "tester",
      pwd: password,
      roles: [{ role: "readWrite", db: name }],
    });
  t.after(async () => {
    await admin.db(name).removeUser("tester");
    await admin.db(name).dropDatabase();
    await admin.close();
  });
  url.username = "tester";
  url.password = password;
  url.searchParams.set("authSource", name);
  const first = openDatabase(url.toString());
  const second = openDatabase(url.toString());
  t.after(() => Promise.all([first.close(), second.close()]));
  const initial = await first.read();
  assert.deepEqual(initial.workspace.projects, []);
  const target = {
    ...initial.workspace,
    support: [{ id: "a", name: "Test scientist" }],
    detectors: [{ id: "b", name: "Test detector" }],
  };
  const update = {
    base: initial.revision,
    revision: randomUUID(),
    changes: changesBetween(initial.workspace, target),
  };
  await first.write(update);
  assert.deepEqual(await second.write(update), { revision: update.revision });
  assert.deepEqual((await second.read()).workspace, target);
  assert.equal(await first.read(update.revision), null);
  await assert.rejects(second.write({ ...update, revision: randomUUID() }), {
    status: 409,
  });
  const invalid = structuredClone(update);
  invalid.base = update.revision;
  invalid.revision = randomUUID();
  invalid.changes.support.upsert[0].name = "Should roll back";
  invalid.changes.detectors.order = [];
  await assert.rejects(first.write(invalid), { status: 422 });
  assert.deepEqual((await second.read()).workspace, target);

  const empty = { ...target, support: [], detectors: [] };
  const remove = {
    base: update.revision,
    revision: randomUUID(),
    changes: changesBetween(target, empty),
  };
  const race = await Promise.allSettled([
    first.write(remove),
    second.write({ ...remove, revision: randomUUID() }),
  ]);
  assert.equal(
    race.filter((result) => result.status === "fulfilled").length,
    1,
  );
  assert.equal(
    race.find((result) => result.status === "rejected").reason.status,
    409,
  );
  assert.deepEqual((await first.read()).workspace, empty);
});
