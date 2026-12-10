import React from "react";

import { ChoiceSelect } from "./PlannerChoices.jsx";

export default function PlannerNote({
  field,
  choices,
  label,
  value = "",
  onChange,
}) {
  if (field === "Program Sponsor") {
    return (
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="" aria-label="No selection" />
        {["FAST", "SMB", "Director", "Other"].map((sponsor) => (
          <option key={sponsor}>{sponsor}</option>
        ))}
      </select>
    );
  }
  if (choices[field]) {
    return <ChoiceSelect {...choices[field]} {...{ label, value, onChange }} />;
  }
  return (
    <span className="planner-note">
      <span className="note-measure" aria-hidden="true">
        {value + " "}
      </span>
      <textarea
        rows={1}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </span>
  );
}
