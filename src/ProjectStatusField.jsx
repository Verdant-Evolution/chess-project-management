import React from "react";

export function projectStatus(project) {
  if (project.active) return "Active";
  return project.completed ? "Completed" : "Inactive";
}

export function statusChanges(status) {
  return { active: status === "Active", completed: status === "Completed" };
}

export default function ProjectStatusField({ value, onChange }) {
  return (
    <label className="project-status-field">
      Project status
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option>Active</option>
        <option>Inactive</option>
        <option>Completed</option>
      </select>
    </label>
  );
}
