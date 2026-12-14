import { readPagesWorkspace, writePagesWorkspace } from "./browserWorkspace.js";
import { changesBetween } from "./workspace.js";
import { withPrimaryScientist } from "./data.js";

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
// Workspace updates are immutable, so earlier versions share unchanged records.
const undoHistory = [];
const redoHistory = [];
let recordedThisTurn = false;
let typingField = null;
let inputEvent = null;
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
export const hasEdits = () => !!pending || (!!saved && saved !== view.workspace);
export function isTextEditor(element) {
  return element?.isContentEditable || element?.matches?.(
    'textarea, input:not([type]), input:is([type=text],[type=search],[type=email],[type=url],[type=tel],[type=password],[type=number])',
  );
}
// Only coalesce writes caused by typing, even if a field keeps focus during another action.
export function trackWorkspaceInput(event) {
  inputEvent = isTextEditor(event.target) ? event.nativeEvent : null;
}
export function setGroup(group, update) {
  const current = view.workspace[group];
  const value = typeof update === "function" ? update(current) : update;
  if (current !== value) setWorkspace({ ...view.workspace, [group]: value });
}
export function setWorkspace(workspace) {
  if (workspace === view.workspace) return;
  redoHistory.length = 0;
  const field = inputEvent?.eventPhase ? inputEvent.target : null;
  if (!recordedThisTurn && !(field && field === typingField)) {
    undoHistory.push(view.workspace);
    if (undoHistory.length > 100) undoHistory.shift();
  }
  if (field && field !== typingField) {
    field.addEventListener("blur", () => { typingField = null; }, { once: true });
  }
  typingField = field;
  if (!recordedThisTurn) {
    // A single action can update multiple lists, such as a detector and its booking.
    recordedThisTurn = true;
    queueMicrotask(() => { recordedThisTurn = false; });
  }
  applyWorkspace(workspace);
}

function restoreHistory(from, to) {
  if (view.status === "conflict" || !from.length) return null;
  to.push(view.workspace);
  const restored = from.pop();
  typingField = null;
  applyWorkspace(restored);
  return restored;
}

export function undoWorkspaceEdit() {
  return restoreHistory(undoHistory, redoHistory);
}

export function redoWorkspaceEdit() {
  return restoreHistory(redoHistory, undoHistory);
}

function applyWorkspace(workspace) {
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
      // A new remote revision is the baseline. Never undo another session's work.
      undoHistory.length = 0;
      redoHistory.length = 0;
      typingField = null;
      saved = { ...data.workspace, projects: data.workspace.projects.map(withPrimaryScientist) };
      publish({ ...data, workspace: saved, status: "ready" });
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
