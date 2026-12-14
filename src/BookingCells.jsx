import React from "react";
import SampleStatusSelect, {
  sampleStatusLabel,
  sampleStatuses,
} from "./SampleStatusSelect.jsx";
import PlannerNote from "./PlannerNote.jsx";
import { WrappingSelect } from "./PlannerChoices.jsx";

export default function BookingCells({
  choices,
  fields,
  project,
  notes,
  context,
  update,
}) {
  const previousSample = sampleStatusLabel(notes?.["Sample Status"]);
  const sample = project ? sampleStatusLabel(project.sample) : previousSample;
  return fields.map((field) => (
    <td key={field} className="booking-field" data-field={field}>
      {field === "Sample Status" ? (
        <span className="booking-sample-status">
          <WrappingSelect display={sample}>
            <SampleStatusSelect
              aria-label={field + " for " + context}
              title={
                project
                  ? "Updates the sample status on the project page"
                  : "Week planning status until a project is assigned"
              }
              value={sample}
              onChange={(value) => update(field, value)}
            />
          </WrappingSelect>
          {project &&
            previousSample &&
            !sampleStatuses.includes(previousSample) &&
            previousSample !== sample && (
              <small>Previous booking note: {previousSample}</small>
            )}
        </span>
      ) : (
        <PlannerNote
          field={field}
          choices={choices}
          label={field + " for " + context}
          value={notes?.[field]}
          onChange={(value) => update(field, value)}
        />
      )}
    </td>
  ));
}
