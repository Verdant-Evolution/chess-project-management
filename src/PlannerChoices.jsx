import React from "react";

export function ChoiceSelect({ items, idField, label, value, onChange }) {
  const assigned = items.find((p) => p.id === value?.[idField]);
  const display =
    assigned?.name || value?.name || (typeof value === "string" ? value : "");
  const previous = display && (!assigned || assigned.retired);
  const active = items.filter((p) => !p.retired);
  return (
    <span className="planner-choice-select">
      <span aria-hidden="true">{display}</span>
      <select
        aria-label={label}
        value={previous ? "previous" : assigned?.id || ""}
        onChange={(event) => {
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
      </select>
    </span>
  );
}
