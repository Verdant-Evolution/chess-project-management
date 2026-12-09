import React, { useState } from "react";
import SampleStatusSelect, {
  sampleStatusLabel,
  sampleStatuses,
} from "./SampleStatusSelect.jsx";
import PlannerNote from "./PlannerNote.jsx";

export default function BookingDetails({
  choices,
  fields,
  project,
  notes,
  context,
  update,
  title = "Planning notes",
}) {
  const [open, setOpen] = useState(false);
  const previousSample = sampleStatusLabel(notes?.["Sample Status"]);
  return (
    <details
      className="week-notes"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary aria-label={title + " for " + context}>{title}</summary>
      {open && (
        <div className="booking-fields">
          {fields.map((field) => (
            <label key={field}>
              <span>
                {field}
                {field === "Sample Status" &&
                  project &&
                  " (shared with project)"}
              </span>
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
            </label>
          ))}
        </div>
      )}
    </details>
  );
}
