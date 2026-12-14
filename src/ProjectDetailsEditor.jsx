import Icon from "./Icon.jsx";
import Dialog from "./Dialog.jsx";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

export function InlineProjectText({ label, value, placeholder, onSave, multiline, required, inputMode, validate }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const errorId = useId();
  const trigger = useRef(null);
  const original = useRef("");
  const discard = useRef(false);

  if (!editing) {
    return (
      <button
        type="button"
        ref={trigger}
        className="inline-project-text"
        title={`Edit ${label}`}
        aria-label={`Edit ${label}: ${value || placeholder}`}
        onClick={() => {
          original.current = value;
          discard.current = false;
          setEditing(true);
        }}
      >
        {value || placeholder}
      </button>
    );
  }

  const Field = multiline ? "textarea" : "input";
  return (
    <>
      <Field
        className="inline-project-field"
        aria-label={label}
        autoFocus
        defaultValue={original.current}
        required={required}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        rows={multiline ? 3 : undefined}
        onFocus={(event) => {
          const field = event.currentTarget;
          field.setSelectionRange(field.value.length, field.value.length);
        }}
        onBlur={(event) => {
          const next = event.currentTarget.value.trim();
          if (!discard.current && validate) {
            const message = validate(next);
            setError(message);
            if (message) return;
          }
          if (!discard.current && next !== original.current && (next || !required)) onSave(next);
          setEditing(false);
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          const cancel = event.key === "Escape";
          const submit = event.key === "Enter" && (!multiline || event.ctrlKey || event.metaKey);
          if (!cancel && !submit) return;
          event.preventDefault();
          event.stopPropagation();
          if (submit && validate) {
            const message = validate(event.currentTarget.value);
            setError(message);
            if (message) return;
          }
          if (submit && required && !event.currentTarget.value.trim()) {
            event.currentTarget.setCustomValidity("Enter a project title.");
            event.currentTarget.reportValidity();
            return;
          }
          discard.current = cancel;
          if (cancel) setError("");
          const field = event.currentTarget;
          flushSync(() => field.blur());
          trigger.current?.focus({ preventScroll: true });
        }}
        onInput={(event) => {
          event.currentTarget.setCustomValidity("");
          if (validate) setError(validate(event.currentTarget.value));
        }}
      />
      {error && <small id={errorId} className="field-error inline-project-error" aria-live="polite">{error}</small>}
    </>
  );
}

export function ProjectDescription({ description, onSave }) {
  const dialog = useRef(null);
  return (
    <>
      <button
        className="text-action description-trigger"
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current.showModal()}
      >
        Description <Icon name="arrow" size={16} />
      </button>
      <Dialog
        className="project-dialog"
        aria-labelledby="description-title"
        ref={dialog}
      >
        <div className="dialog-content description-content">
          <h2 id="description-title">Description</h2>
          <InlineProjectText label="project description" value={description} placeholder="Add a description…" multiline onSave={onSave} />
          <div className="dialog-actions">
            <button type="button" className="button secondary" onClick={() => dialog.current.close()}>Close</button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
