import React from "react";
import { priorities } from "./plannerData.js";

export default function PrioritySelect({
  value,
  onChange,
  label,
  unassignedLabel = "Unassigned",
}) {
  return (
    <select
      className="priority-select"
      data-priority={value}
      value={value}
      aria-label={label}
      onChange={(event) => onChange(event.target.value)}
    >
      {priorities.map((priority) => {
        const text = priority === "Unassigned" ? unassignedLabel : priority;
        return (
          <option
            key={priority}
            value={priority}
            data-priority={priority}
            aria-label={text}
          >
            ● {text}
          </option>
        );
      })}
    </select>
  );
}
