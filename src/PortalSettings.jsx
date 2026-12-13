import React, { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { supportList, detectorList } from "./portalLists.js";

function ResourceList({ config, items, updateItems }) {
  const input = useRef(null);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const active = items.filter((item) => !item.retired);

  function reset() {
    setEditing(null);
    setName("");
    setError("");
  }
  function save(event) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Enter a name.");
      return;
    }
    const match = items.find(
      (item) =>
        item.name.toLowerCase() === trimmed.toLowerCase() &&
        !item.retired &&
        item.id !== editing,
    );
    if (match) {
      setError("This name is already on the list.");
      return;
    }
    const returning = items.find(
      (item) =>
        item.retired && item.name.toLowerCase() === trimmed.toLowerCase(),
    );
    const id = editing ?? returning?.id;
    updateItems(
      id
        ? items.map((p) =>
            p.id === id ? { ...p, name: trimmed, retired: false } : p,
          )
        : [...items, { id: crypto.randomUUID(), name: trimmed }],
    );
    reset();
    input.current.focus();
  }
  return (
    <section
      className="resource-list"
      aria-labelledby={config.inputId + "-title"}
    >
      <h2 id={config.inputId + "-title"}>{config.title}</h2>
      <p>{config.help}</p>
      {!active.length && <p className="empty-list">{config.empty}</p>}
      <ul className="resource-items">
        {active.map((item) => (
          <li key={item.id}>
            <span>{item.name}</span>
            <button
              className="text-action"
              aria-label={"Rename " + item.name}
              onClick={() => {
                flushSync(() => {
                  setEditing(item.id);
                  setName(item.name);
                  setError("");
                });
                input.current.focus();
                input.current.select();
              }}
            >
              Rename
            </button>
            <button
              className="text-action"
              aria-label={"Remove " + item.name}
              onClick={() => {
                updateItems(
                  items.map((p) =>
                    p.id === item.id ? { ...p, retired: true } : p,
                  ),
                );
                if (editing === item.id) reset();
              }}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={save}>
        <label htmlFor={config.inputId}>
          {editing ? "Edit name" : config.newLabel}
        </label>
        <input
          ref={input}
          id={config.inputId}
          value={name}
          required
          onChange={(e) => {
            setName(e.target.value);
            setError("");
          }}
        />
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <div className="resource-form-actions">
          {editing && (
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                reset();
                input.current.focus();
              }}
            >
              Cancel edit
            </button>
          )}
          <button className="button primary" disabled={!name.trim()}>
            {editing ? "Save" : "Add"}
          </button>
        </div>
      </form>
    </section>
  );
}

export default function PortalSettings({
  support,
  detectors,
  admin,
  importFile,
}) {
  const [importError, setImportError] = useState("");
  return (
    <>
      <a className="back-link" href="#/">
        ‹ &nbsp; Back to projects
      </a>
      <h1>Laboratory settings</h1>
      {admin ? (
        <div className="portal-lists">
          {support.canManageSupport && <ResourceList config={supportList} {...support} />}
          <ResourceList config={detectorList} {...detectors} />
          <details className="resource-list">
            <summary>Import a previous browser’s data</summary>
            <p>
              Choose a CHESS browser export to review its records before
              importing.
            </p>
            <input
              type="file"
              accept=".json,application/json"
              aria-label="Choose browser export"
              onChange={async (event) => {
                const file = event.target.files[0];
                event.target.value = "";
                if (!file) return;
                try {
                  setImportError("");
                  await importFile(file);
                } catch {
                  setImportError(
                    "Could not read this dashboard export. Check the file and wait for any pending saves.",
                  );
                }
              }}
            />
            {importError && <p role="alert">{importError}</p>}
          </details>
        </div>
      ) : (
        <p className="page-subtitle">
          Laboratory settings are managed by the administrator.
        </p>
      )}
    </>
  );
}
