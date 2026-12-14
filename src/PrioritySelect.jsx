import React from "react";
import SelectWidth from "./SelectWidth.jsx";
import { priorities } from "./plannerData.js";

export default function PrioritySelect({
  id,
  value,
  onChange,
  label,
  unassignedLabel = "Unassigned",
  includePriorityLabel = false,
}) {
  function optionLabel(priority) {
    if (priority === "Unassigned") return unassignedLabel;
    return includePriorityLabel ? `${priority} priority` : priority;
  }
  const select = (
    <select
      id={id}
      className="priority-select"
      data-priority={value}
      value={value}
      aria-label={label}
      onChange={(event) => onChange(event.target.value)}
    >
      {priorities.map((priority) => {
        const text = optionLabel(priority);
        return (
          <option
            key={priority}
            value={priority}
            data-priority={priority}
            aria-label={text}
          >
            {text}
          </option>
        );
      })}
    </select>
  );
  if (!includePriorityLabel) return select;
  return (
    <span className="project-priority-control" data-priority={value}>
      <SelectWidth labels={priorities} value={value}
        renderLabel={priority => <span className="priority-indicator">{optionLabel(priority)}</span>} />
      {select}
    </span>
  );
}
