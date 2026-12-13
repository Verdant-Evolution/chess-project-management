import { readPagesWorkspace, writePagesWorkspace } from "./browserWorkspace.js";
import { changesBetween } from "./workspace.js";

const url = import.meta.env.BASE_URL + "api/workspace";
let view = {
  workspace: null,
  revision: null,
  pristine: false,
  status: "loading",
};
let saved;
let pending;
let running = false;
let reading = false;
const listeners = new Set();
export const snapshot = () => view;
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function publish(changes) {
  view = { ...view, ...changes };
  for (const listener of listeners) listener();
}
export const hasEdits = () => !!saved && saved !== view.workspace;
export function setGroup(group, update) {
  const current = view.workspace[group];
  const value = typeof update === "function" ? update(current) : update;
  if (current !== value) setWorkspace({ ...view.workspace, [group]: value });
}
export function setWorkspace(workspace) {
  const blocked = ["conflict", "save-error"].includes(view.status);
  publish({ workspace, status: blocked ? view.status : "saving" });
  // Coalesce synchronous edits, including changes to linked projects and cycles.
  if (!blocked) queueMicrotask(save);
}
async function readRemote(revision) {
  const response = await fetch(url, {
    headers: revision ? { "If-None-Match": '"' + revision + '"' } : {},
  });
  if (!response.ok && response.status !== 304) throw new Error();
  return response.status === 304 ? null : await response.json();
}
export async function refresh() {
  if (reading || running || hasEdits()) return;
  reading = true;
  const revision = view.revision;
  try {
    const data = import.meta.env.MODE === "pages" ? readPagesWorkspace(revision) : await readRemote(revision);
    if (hasEdits() || running || view.revision !== revision) return;
    if (data) {
      saved = data.workspace;
      publish({ ...data, status: "ready" });
    } else publish({ status: "ready" });
  } catch {
    if (!hasEdits() && view.revision === revision)
      publish({ status: "load-error" });
  } finally {
    reading = false;
  }
}
async function writeRemote() {
  const response = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(pending.body),
  });
  if (response.status === 409) return null;
  if (!response.ok) {
    // A rejected payload can be corrected. An ambiguous network failure
    // must retry the original revision in case MongoDB already committed.
    if (response.status === 422 || response.status === 413) pending = null;
    const error = await response.json();
    throw new Error(error.error);
  }
  const { revision } = await response.json();
  return revision;
}
export async function save() {
  if (running || view.status === "conflict") return;
  running = true;
  try {
    while (hasEdits()) {
      if (!pending) {
        const target = view.workspace;
        const changes = changesBetween(saved, target);
        if (!Object.keys(changes).length) {
          saved = target;
          continue;
        }
        pending = {
          target,
          body: { base: view.revision, revision: crypto.randomUUID(), changes },
        };
      }
      const revision = import.meta.env.MODE === "pages" ? await writePagesWorkspace(pending) : await writeRemote();
      if (!revision) {
        publish({ status: "conflict" });
        return;
      }
      saved = pending.target;
      pending = null;
      publish({ revision, pristine: false });
    }
    publish({ status: "ready" });
  } catch (error) {
    publish({ status: "save-error", message: error.message });
  } finally {
    running = false;
  }
}
