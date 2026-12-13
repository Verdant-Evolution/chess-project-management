import React, { useEffect, useState, useSyncExternalStore } from "react";
import { STORAGE_KEY } from "./data.js";
import { pagesMode, readLegacyRecords } from "./browserWorkspace.js";
import { supportList, detectorList } from "./portalLists.js";
import { groups, recordKey } from "./workspace.js";
import {
  hasEdits,
  refresh,
  save,
  setWorkspace,
  snapshot,
  subscribe,
} from "./workspaceClient.js";

const dismissed = "chess-portal-browser-import-v1";
function readBrowserCopy() {
  try {
    return localStorage.getItem(dismissed)
      ? null
      : readLegacyRecords(localStorage);
  } catch (error) {
    return error.name === "SecurityError" ? null : { error: true };
  }
}
function exportDraft(workspace) {
  const link = document.createElement("a");
  const backup = {
    [STORAGE_KEY]: JSON.stringify(workspace.projects),
    "cornell-chess-cycle-planner-v1": JSON.stringify(workspace.cycles),
    [supportList.key]: JSON.stringify(workspace.support),
    [detectorList.key]: JSON.stringify(workspace.detectors),
  };
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(backup)], { type: "application/json" }),
  );
  link.href = url;
  link.download = "chess-dashboard-unsaved.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function BrowserImport({ legacy, view, finish }) {
  const [replace, setReplace] = useState(false);
  const [importing, setImporting] = useState(false);
  useEffect(() => {
    if (importing && view.status === "ready" && !hasEdits()) finish();
  }, [importing, view.status, finish]);
  if (legacy.error)
    return (
      <section className="storage-warning" role="alert">
        <p>
          This browser has saved records that could not be read. Its original
          copy is still available.
        </p>
        <button className="button secondary" onClick={finish}>
          {pagesMode ? "Keep current data" : "Use database"}
        </button>
      </section>
    );
  const next = { ...view.workspace };
  let overlapping = 0;
  for (const group of groups) {
    if (!legacy.copy[group]) continue;
    if (view.pristine) {
      next[group] = legacy.copy[group];
      continue;
    }
    const merged = new Map(
      next[group].map((row) => [recordKey(group, row), row]),
    );
    for (const row of legacy.copy[group]) {
      const key = recordKey(group, row);
      if (merged.has(key)) {
        if (JSON.stringify(merged.get(key)) === JSON.stringify(row)) continue;
        overlapping++;
        if (!replace) continue;
      }
      merged.set(key, row);
    }
    next[group] = [...merged.values()];
  }
  return (
    <section className="workspace-import" aria-label="Browser data import">
      <h2>Import saved dashboard records?</h2>
      <p>
        {Object.entries(legacy.copy)
          .map(([group, rows]) => rows.length + " " + group)
          .join(" · ")}
      </p>
      <p>
        {view.pristine
          ? "Use these saved records to initialize the dashboard."
          : "Import missing records into the dashboard."}{" "}
        The original copy will be retained.
      </p>
      {!!overlapping && (
        <label>
          <input
            type="checkbox"
            checked={replace}
            onChange={(e) => setReplace(e.target.checked)}
          />{" "}
          Replace {overlapping} differing dashboard records with their browser
          copies
        </label>
      )}
      <div>
        <button
          className="button primary"
          disabled={importing}
          onClick={() => {
            setImporting(true);
            setWorkspace(next);
          }}
        >
          Import browser data
        </button>{" "}
        <button
          className="button secondary"
          disabled={importing}
          onClick={finish}
        >
          {pagesMode ? "Keep current data" : "Use database"}
        </button>
      </div>
    </section>
  );
}

export default function WorkspaceGate({ children }) {
  const view = useSyncExternalStore(subscribe, snapshot);
  const [legacy, setLegacy] = useState(() => pagesMode ? null : readBrowserCopy());
  async function importFile(file) {
    if (hasEdits())
      throw new Error("Wait for your edits to save before importing.");
    const data = JSON.parse(await file.text());
    const legacy = readLegacyRecords({ getItem: (key) => data[key] ?? null });
    if (!legacy)
      throw new Error("Choose a browser export from the CHESS dashboard.");
    setLegacy(legacy);
  }
  useEffect(() => {
    refresh();
    const check = () => {
      if (!document.hidden) refresh();
    };
    const timer = setInterval(check, 15000);
    const warn = (event) => {
      if (hasEdits()) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("focus", check);
    window.addEventListener("beforeunload", warn);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", check);
      window.removeEventListener("beforeunload", warn);
    };
  }, []);
  function finish() {
    try {
      localStorage.setItem(dismissed, "1");
    } catch {
      /* Device preference only. */
    }
    setLegacy(null);
  }
  const error = view.status.endsWith("error") || view.status === "conflict";
  return (
    <>
      {error && (
        <section className="storage-warning" role="alert">
          <p>
            {view.status === "conflict"
              ? "Another session changed the dashboard. Download your unsaved edits before reloading."
              : view.status === "load-error"
                ? "Could not load the dashboard."
                : "Changes have not been saved. " + (view.message ?? "")}
          </p>
          {view.status !== "conflict" && (
            <button
              className="button secondary"
              onClick={view.status === "load-error" ? refresh : save}
            >
              Retry
            </button>
          )}
          {hasEdits() && (
            <>
              {" "}
              <button
                className="button secondary"
                onClick={() => exportDraft(view.workspace)}
              >
                Download edits
              </button>{" "}
              <button
                className="button secondary"
                onClick={() => location.reload()}
              >
                Reload dashboard
              </button>
            </>
          )}
        </section>
      )}
      {!view.workspace ? (
        !error && <p role="status">Loading dashboard…</p>
      ) : legacy ? (
        <BrowserImport legacy={legacy} view={view} finish={finish} />
      ) : (
        children(view.workspace, importFile, view.canManageSupport)
      )}
    </>
  );
}
