import CloseButton from "./CloseButton.jsx";
import Icon from "./Icon.jsx";
import Dialog from "./Dialog.jsx";
import React, {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { getProjectNumberError, projectWorkflowProgress } from "./data.js";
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
  const Panel = desktop ? "aside" : Dialog;
  const panel = useRef(null);
  const title = useRef(null);
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description || "");
  const [number, setNumber] = useState(String(project.id));
  const [priority, setPriority] = useState(project.priority || "Unassigned");
  const [status, setStatus] = useState(projectStatus(project));
  const progress = projectWorkflowProgress(project);
  const numberError = getProjectNumberError(number, projects, project.id);

  useLayoutEffect(() => {
    if (!desktop && !panel.current.open) panel.current.showModal();
    title.current.focus({ preventScroll: true });
  }, [desktop]);

  useEffect(() => {
    if (!desktop) return;
    function dismiss(event) {
      if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("dialog:modal, :popover-open")) {
        onClose();
      }
    }
    function dismissOutside(event) {
      if (!event.composedPath().includes(panel.current)) onClose(false);
    }
    document.addEventListener("click", dismissOutside, true);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("click", dismissOutside, true);
      document.removeEventListener("keydown", dismiss);
    };
  }, [desktop, onClose]);

  function save(event) {
    event.preventDefault();
    if (!name.trim() || numberError) return;
    onSave(project.id, {
      name: name.trim(),
      id: Number(number),
      description: description.trim(),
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
      onClose={desktop ? undefined : () => onClose()}
    >
      <header className="team-sidebar-header">
        <div>
          <h2 id="planner-project-title" tabIndex={-1} ref={title}>
            MSN-C #{project.id}
          </h2>
          <p className="editor-project-links">
            <a href={`#/projects/${project.id}`}>Project dashboard <Icon name="arrow" size={16} /></a>
          </p>
        </div>
        <CloseButton className="editor-close" label="Close project editor" onClick={() => onClose()} />
      </header>
      <div className="team-sidebar-scroll team-sidebar-body">
        <section className="workflow-preview" aria-label="Project milestones">
          <div className="workflow-preview-heading">
            <h3>Milestones</h3>
            <span>{progress.done} / {progress.total} complete</span>
          </div>
          <div className="workflow-phases">
            {progress.phases.map(({ label, done, total }) => (
              <div key={label}>
                <progress aria-label={label} value={done} max={total} aria-valuetext={`${done} of ${total} complete`} />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </section>
        <form id="planner-project-form" onSubmit={save}>
          <label>
            MSN-C project number
            <input
              inputMode="numeric"
              required
              value={number}
              onChange={event => setNumber(event.target.value)}
              aria-invalid={!!numberError}
              aria-describedby={numberError ? "planner-number-error" : undefined}
            />
          </label>
          {numberError && <small className="field-error" id="planner-number-error">{numberError}</small>}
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
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <label>
            Priority
            <PrioritySelect value={priority} onChange={setPriority} />
          </label>
          <ProjectStatusField value={status} onChange={setStatus} />
        </form>
      </div>
      <div className="dialog-actions editor-actions">
        <button type="button" className="button secondary" onClick={() => onClose()}>
          Cancel
        </button>
        <button form="planner-project-form" type="submit" className="button primary" disabled={!name.trim() || !!numberError}>
          Save changes
        </button>
      </div>
    </Panel>,
    document.body,
  );
}
