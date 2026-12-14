import React from "react";

import { ChoiceSelect, WrappingSelect } from "./PlannerChoices.jsx";

import { beamModes, programSponsors } from "./plannerData.js";

function savedBeamMode(value) {
  const text = value.trim().toLowerCase();
  if (!text) return "";
  if (/^mono(?: beam)?$/.test(text)) return beamModes[0];
  if (/^white(?: beam)?$/.test(text)) return beamModes[1];
  if (/^mono(?: beam)?\s*(?:\/|&|and)\s*white(?: beam)?$/.test(text)) return beamModes[2];
  return value;
}

export default function PlannerNote({
  field,
  choices,
  label,
  value = "",
  onChange,
}) {
  if (field === "Mono/White" || field === "Program Sponsor") {
    const isBeamMode = field === "Mono/White";
    const options = isBeamMode ? beamModes : programSponsors;
    const selected = isBeamMode ? savedBeamMode(value ?? "") : value;
    return (
      <WrappingSelect display={selected}>
        <select
          aria-label={label}
          value={selected}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="" aria-label="No selection" />
          {isBeamMode && selected && !options.includes(selected) && (
            <option disabled value={selected}>{selected}</option>
          )}
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </WrappingSelect>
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
