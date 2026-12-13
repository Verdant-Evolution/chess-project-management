import React, { useId, useRef } from "react";

export function ChoiceSelect({ items, idField, label, value, onChange, onAdd }) {
  const inputId = useId();
  const dialog = useRef(null);
  const assigned = items.find((p) => p.id === value?.[idField]);
  const display =
    assigned?.name || value?.name || (typeof value === "string" ? value : "");
  const previous = display && (!assigned || assigned.retired);
  const active = items.filter((p) => !p.retired);
  return (
    <>
      <span className="planner-choice-select">
        <span aria-hidden="true">{display}</span>
        <select
          aria-label={label}
          value={previous ? "previous" : assigned?.id || ""}
          onChange={(event) => {
            if (onAdd && event.target.selectedOptions[0]?.dataset.add) {
              dialog.current.showModal();
              return;
            }
            const item = active.find((p) => p.id === event.target.value);
            onChange(item ? { [idField]: item.id, name: item.name } : "");
          }}
        >
          <option value="" aria-label="No selection" />
          {previous && <option value="previous">{display}</option>}
          {active.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
          {onAdd && <option data-add="true" value="add-support">+ Add support staff…</option>}
        </select>
      </span>
      {onAdd && (
        <dialog
          className="project-dialog support-staff-dialog"
          ref={dialog}
          aria-labelledby={inputId + "-title"}
          onClose={event => event.currentTarget.querySelector("form").reset()}
        >
          <div className="dialog-content">
            <h2 id={inputId + "-title"}>Add support staff</h2>
            <form onSubmit={event => {
              event.preventDefault();
              const name = event.currentTarget.elements.staff.value.trim();
              if (!name) return;
              const member = onAdd(name);
              onChange({ [idField]: member.id, name: member.name });
              dialog.current.close();
            }}>
              <label htmlFor={inputId}>Staff name</label>
              <input id={inputId} name="staff" required pattern=".*\S.*" autoFocus />
              <div className="dialog-actions">
                <button type="button" className="button secondary" onClick={() => dialog.current.close()}>
                  Cancel
                </button>
                <button type="submit" className="button primary">Add and select</button>
              </div>
            </form>
          </div>
        </dialog>
      )}
    </>
  );
}
