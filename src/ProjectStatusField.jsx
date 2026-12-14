import React from "react";

export const projectStatuses = ["Active", "Inactive", "Completed"];

export function projectStatus(project) {
  if (project.active) return "Active";
  return project.completed ? "Completed" : "Inactive";
}

export function statusChanges(status) {
  return { active: status === "Active", completed: status === "Completed" };
}

export function ProjectStatusSelect({ value, onChange }) {
  return (
    <select aria-label="Project status" data-project-status={value} value={value} onChange={(event) => onChange(event.target.value)}>
      {projectStatuses.map((status) => (
        <option key={status} value={status} data-project-status={status} aria-label={status}>
          {status}
        </option>
      ))}
    </select>
  );
}

export default function ProjectStatusField({ value, onChange }) {
  return (
    <label className="project-status-field">
      Project status
      <ProjectStatusSelect value={value} onChange={onChange} />
    </label>
  );
}
