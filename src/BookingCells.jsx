import React from "react";
import SampleStatusSelect, {
  sampleStatusLabel,
  sampleStatuses,
} from "./SampleStatusSelect.jsx";
import PlannerNote from "./PlannerNote.jsx";

export default function BookingCells({
  choices,
  fields,
  project,
  notes,
  context,
  update,
}) {
  const previousSample = sampleStatusLabel(notes?.["Sample Status"]);
  return fields.map((field) => (
    <td key={field} className="booking-field" data-field={field}>
      {field === "Sample Status" ? (
        <span className="booking-sample-status">
          <SampleStatusSelect
            aria-label={field + " for " + context}
            title={
              project
                ? "Updates the sample status on the project page"
                : "Week planning status until a project is assigned"
            }
            value={project ? project.sample : previousSample}
            onChange={(value) => update(field, value)}
          />
          {project &&
            previousSample &&
            !sampleStatuses.includes(previousSample) &&
            previousSample !== sampleStatusLabel(project.sample) && (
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
