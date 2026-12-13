import { MongoClient } from "mongodb";
import { randomUUID } from "node:crypto";
import { groups, recordKey } from "../src/workspace.js";
import { initialProjects } from "../src/data.js";
import { exampleCycles } from "../src/plannerData.js";

export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const invalid = () => {
  throw new RequestError(422, "Invalid workspace changes.");
};
const conflict = () => {
  throw new RequestError(409, "The workspace changed in another session.");
};
const validKey = (group, key) =>
  group === "projects"
    ? Number.isSafeInteger(key) && key > 0
    : typeof key === "string" && key.length > 0;
const uuid = (value) =>
  typeof value === "string" &&
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const validDate = (s) =>
  typeof s === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s));
function validateItem(group, value) {
  if (
    !value ||
    typeof value !== "object" ||
    !validKey(group, recordKey(group, value))
  )
    invalid();
  if (typeof value.name !== "string" || !value.name.trim()) invalid();
  if (
    group === "projects" &&
    (typeof value.active !== "boolean" ||
      !Number.isInteger(value.stage) ||
      !Array.isArray(value.requirements) ||
      value.requirements.length !== 3 ||
      !value.requirements.every((flag) => typeof flag === "boolean") ||
      !["teamMembers", "beamtimes", "slatedCycles"].every(
        (field) => value[field] == null || Array.isArray(value[field]),
      ))
  )
    invalid();
  if (group === "cycles") {
    if (
      value.start &&
      (!Number.isInteger(value.weekCount) ||
        value.weekCount < 1 ||
        value.weekCount > 520 ||
        !validDate(value.start) ||
        !validDate(value.firstWeek) ||
        !Array.isArray(value.machineWeeks))
    )
      invalid();
    if (
      !Array.isArray(value.schedules) ||
      !value.schedules.some((s) => s?.id === value.current) ||
      !value.schedules.every(
        (s) =>
          typeof s?.id === "string" &&
          Array.isArray(s.entries) &&
          s.entries.every(
            (e) =>
              e &&
              typeof e.id === "string" &&
              validKey("projects", e.projectId) &&
              ["ID1A3", "ID3A"].includes(e.beam) &&
              Number.isInteger(e.week) &&
              e.week >= 1 &&
              e.week <= value.weekCount,
          ),
      )
    )
      invalid();
  }
}

export function openDatabase(uri, { examples = false, tls = false } = {}) {
  if (!/^mongodb(?:\+srv)?:\/\/[^/]+\/[^/?#]+(?:\?[^#]*)?$/.test(uri ?? "")) {
    throw new Error("Configure MONGODB_URI with an explicit database name.");
  }
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000,
    ...(tls && { tls: true }),
  });
  const db = client.db();
  const meta = db.collection("workspace");
  const options = {
    readConcern: { level: "snapshot" },
    writeConcern: { w: "majority", j: true },
  };
  const transaction = (fn) =>
    client.withSession((s) => s.withTransaction(() => fn(s), options));
  let initializing;
  async function initialize() {
    // Create collections before the first transaction, including initially empty lists.
    for (const name of ["workspace", ...groups]) {
      try {
        await db.createCollection(name);
      } catch (error) {
        if (error.code !== 48) throw error;
      }
    }
    await transaction(async (session) => {
      if (await meta.findOne({ _id: "portal" }, { session })) return;
      const seed = {
        projects: examples ? initialProjects : [],
        cycles: examples ? exampleCycles() : [],
        support: [],
        detectors: [],
      };
      const order = {};
      for (const group of groups) {
        order[group] = seed[group].map((item) => recordKey(group, item));
        if (seed[group].length)
          await db.collection(group).insertMany(
            seed[group].map((item) => ({
              _id: recordKey(group, item),
              value: item,
            })),
            { session },
          );
      }
      await meta.insertOne(
        { _id: "portal", revision: randomUUID(), pristine: true, order },
        { session },
      );
    });
  }
  async function ready() {
    initializing ??= initialize().catch((error) => {
      initializing = undefined;
      throw error;
    });
    await initializing;
  }
  async function read(knownRevision) {
    await ready();
    return transaction(async (session) => {
      const { revision, order, pristine } = await meta.findOne(
        { _id: "portal" },
        { session },
      );
      if (knownRevision === revision) return null;
      const workspace = {};
      for (const group of groups) {
        const rows = await db.collection(group).find({}, { session }).toArray();
        const byId = new Map(rows.map((row) => [row._id, row.value]));
        workspace[group] = order[group].map((id) => byId.get(id));
      }
      return { revision, workspace, pristine };
    });
  }
  async function write(body) {
    if (
      !body ||
      !uuid(body.base) ||
      !uuid(body.revision) ||
      body.base === body.revision ||
      !body.changes ||
      typeof body.changes !== "object" ||
      !Object.keys(body.changes).length
    )
      invalid();
    await ready();
    return transaction(async (session) => {
      const state = await meta.findOne({ _id: "portal" }, { session });
      if (state.revision === body.revision) return { revision: body.revision };
      if (state.revision !== body.base) conflict();
      for (const [group, change] of Object.entries(body.changes)) {
        if (
          !groups.includes(group) ||
          !change ||
          !Array.isArray(change.remove) ||
          !Array.isArray(change.upsert) ||
          !Array.isArray(change.order)
        )
          invalid();
        const ids = new Set(state.order[group]);
        const operations = [];
        for (const id of change.remove) {
          if (!validKey(group, id) || !ids.delete(id)) invalid();
          operations.push({ deleteOne: { filter: { _id: id } } });
        }
        for (const item of change.upsert) {
          validateItem(group, item);
          const id = recordKey(group, item);
          ids.add(id);
          operations.push({
            replaceOne: {
              filter: { _id: id },
              replacement: { _id: id, value: item },
              upsert: true,
            },
          });
        }
        if (
          change.order.length !== ids.size ||
          !change.order.every((id) => ids.delete(id))
        )
          invalid();
        if (operations.length)
          await db.collection(group).bulkWrite(operations, { session });
        state.order[group] = change.order;
      }
      await meta.updateOne(
        { _id: "portal" },
        {
          $set: {
            order: state.order,
            revision: body.revision,
            pristine: false,
          },
        },
        { session },
      );
      return { revision: body.revision };
    });
  }
  return {
    read,
    write,
    ready,
    ping: () => db.command({ ping: 1 }),
    close: () => client.close(),
  };
}
