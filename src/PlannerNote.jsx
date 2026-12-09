import React from "react";

import { ChoiceSelect } from "./PlannerChoices.jsx";

function SwapCheckbox({ value, label, onChange }) {
  const text = String(value ?? "").trim();
  const checked = /^(yes|y|true|1|on)$/i.test(text);
  const needsReview = !checked && !/^(no|n|false|0|off)?$/i.test(text);
  return (
    <span className="swap-field">
      <input
        type="checkbox"
        aria-label={label}
        ref={(input) => {
          if (input) input.indeterminate = needsReview;
        }}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {needsReview && <small>Previous entry: {text}</small>}
    </span>
  );
}

export default function PlannerNote({
  field,
  choices,
  label,
  value = "",
  onChange,
}) {
  if (field === "FAST/SMB Swap")
    return <SwapCheckbox {...{ value, label, onChange }} />;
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
