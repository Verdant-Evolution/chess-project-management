import React, {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { getProjectNumberError } from "./data.js";
import ProjectStatusField, {
  projectStatus,
  statusChanges,
} from "./ProjectStatusField.jsx";
import PrioritySelect from "./PrioritySelect.jsx";

const wide = window.matchMedia("(min-width: 1001px)");
function watchWidth(listener) {
  wide.addEventListener("change", listener);
  return () => wide.removeEventListener("change", listener);
}

export default function PlannerProjectEditor({
  project,
  projects,
  onSave,
  onClose,
}) {
  const desktop = useSyncExternalStore(watchWidth, () => wide.matches);
  const Panel = desktop ? "aside" : "dialog";
  const panel = useRef(null);
  const title = useRef(null);
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description || "");
  const [number, setNumber] = useState(String(project.id));
  const [priority, setPriority] = useState(project.priority || "Unassigned");
  const [status, setStatus] = useState(projectStatus(project));
  const numberError = !number.trim()
    ? "Enter a project ID."
    : getProjectNumberError(
        number,
        projects.filter((p) => p.id !== project.id),
      );

  useLayoutEffect(() => {
    if (!desktop && !panel.current.open) panel.current.showModal();
    title.current.focus({ preventScroll: true });
  }, [desktop]);

  function save(event) {
    event.preventDefault();
    if (numberError || !name.trim()) return;
    onSave(project.id, {
      name: name.trim(),
      description: description.trim(),
      id: Number(number),
      priority,
      ...statusChanges(status),
    });
    onClose();
  }

  return createPortal(
    <Panel
      ref={panel}
      className="team-sidebar planner-project-editor"
      data-open="true"
      aria-labelledby="planner-project-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (desktop && e.key === "Escape") onClose();
      }}
    >
      <header className="team-sidebar-header">
        <div>
          <h2 id="planner-project-title" tabIndex={-1} ref={title}>
            Edit project
          </h2>
          <p>MSN-C #{project.id}</p>
        </div>
        <button
          className="icon-button"
          aria-label="Close project editor"
          onClick={onClose}
        >
          ×
        </button>
      </header>
      <div className="team-sidebar-scroll team-sidebar-body">
        <form onSubmit={save}>
          <label>
            Project name
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Description
            <textarea
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <label>
            Project ID
            <input
              inputMode="numeric"
              required
              value={number}
              aria-invalid={!!numberError}
              aria-describedby={numberError ? "planner-id-error" : undefined}
              onChange={(e) => setNumber(e.target.value)}
            />
          </label>
          {numberError && <small id="planner-id-error">{numberError}</small>}
          <label>
            Priority
            <PrioritySelect value={priority} onChange={setPriority} />
          </label>
          <ProjectStatusField value={status} onChange={setStatus} />
          <div className="dialog-actions">
            <button
              type="button"
              className="button secondary"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              className="button primary"
              disabled={!!numberError || !name.trim()}
            >
              Save changes
            </button>
          </div>
        </form>
      </div>
    </Panel>,
    document.body,
  );
}
