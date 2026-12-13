import { loadProjects, initialProjects, STORAGE_KEY, LEGACY_STORAGE_KEY } from "./data.js";
import { normalizeCycles, exampleCycles } from "./plannerData.js";
import { supportList, detectorList } from "./portalLists.js";

export const pagesMode = import.meta.env.MODE === "pages";
const workspaceKey = "cornell-chess-pages-workspace-v1";

export function readLegacyRecords(storage) {
  const pagesCopy = storage.getItem(workspaceKey);
  if (pagesCopy !== null) return { copy: JSON.parse(pagesCopy).workspace };
  const copy = {};
  if (
    storage.getItem(STORAGE_KEY) !== null ||
    storage.getItem(LEGACY_STORAGE_KEY) !== null
  )
    copy.projects = loadProjects(storage);
  for (const [group, key] of [
    ["cycles", "cornell-chess-cycle-planner-v1"],
    ["support", supportList.key],
    ["detectors", detectorList.key],
  ]) {
    const raw = storage.getItem(key);
    if (raw === null) continue;
    const rows = JSON.parse(raw);
    if (
      !Array.isArray(rows) ||
      !rows.every(
        (row) =>
          row &&
          typeof row.name === "string" &&
          (group === "cycles" || typeof row.id === "string"),
      )
    )
      throw new Error("Invalid records");
    copy[group] = group === "cycles" ? normalizeCycles(rows) : rows;
  }
  return Object.keys(copy).length ? { copy } : null;
}

export function readPagesWorkspace(knownRevision) {
  const stored = localStorage.getItem(workspaceKey);
  const snapshot = stored ? JSON.parse(stored) : null;
  if (snapshot && snapshot.revision === knownRevision) return null;
  if (snapshot) return { ...snapshot, canManageSupport: true };

  if (knownRevision === "initial") return null;
  const legacy = readLegacyRecords(localStorage)?.copy ?? {};
  return {
    workspace: { projects: initialProjects, cycles: exampleCycles(), support: [], detectors: [], ...legacy },
    revision: "initial", pristine: !Object.keys(legacy).length, canManageSupport: true,
  };
}

export function writePagesWorkspace({ body, target }) {
  return navigator.locks.request(workspaceKey, () => {
    const current = readPagesWorkspace();
    if (current.revision !== body.revision) {
      if (current.revision !== body.base) return null;
      localStorage.setItem(workspaceKey, JSON.stringify({
        workspace: target, revision: body.revision, pristine: false,
      }));
    }
    return body.revision;
  });
}
