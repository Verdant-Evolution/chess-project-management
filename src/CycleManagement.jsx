import React, { useState } from "react";
import CycleSetup from "./CycleSetup.jsx";
import { formatDate } from "./data.js";
import { newCycle } from "./plannerData.js";

export default function CycleManagement({ cycles, setCycles, updateCycleReferences, admin }) {
  const [editing, setEditing] = useState(null);
  const selected = cycles.find(cycle => cycle.name === editing);

  function save(name, calendar) {
    if (selected) {
      setCycles(items => items.map(cycle => cycle.name === selected.name
        ? { ...cycle, ...calendar, name } : cycle));
      if (selected.name !== name) updateCycleReferences(selected.name, name);
    } else {
      setCycles(items => [...items, newCycle(name, calendar)]);
    }
    setEditing(null);
  }

  function remove(name) {
    if (!admin || !window.confirm(
      `Delete cycle ${name} and its schedules, bookings, planning notes, and project cycle flags? Projects are kept. This cannot be undone.`
    )) return;
    setCycles(items => items.filter(cycle => cycle.name !== name));
    updateCycleReferences(name, null);
  }

  return (
    <section className="cycle-management">
      <a className="back-link" href="#/">‹ &nbsp; Back to projects</a>
      <div className="section-toolbar">
        <h1>Manage cycles</h1>
        <button className="button secondary" onClick={() => setEditing("")}>
          + Add cycle
        </button>
      </div>
      {cycles.length === 0 ? <p className="plan-panel">No cycles yet.</p> : (
        <ul className="cycle-directory">
          {cycles.map(cycle => (
            <li key={cycle.name}>
              <h2>{cycle.name}</h2>
              {cycle.start ? (
                <dl className="cycle-calendar-summary">
                  <div><dt>Alignment</dt><dd>{formatDate(cycle.start)}</dd></div>
                  <div><dt>First week</dt><dd>{formatDate(cycle.firstWeek)}</dd></div>
                  <div><dt>Duration</dt><dd>{cycle.weekCount} {cycle.weekCount === 1 ? "week" : "weeks"}</dd></div>
                </dl>
              ) : <p className="cycle-calendar-summary">Calendar not set</p>}
              {admin && <div className="cycle-row-actions">
                <button className="button secondary" aria-label={`Edit cycle ${cycle.name}`} onClick={() => setEditing(cycle.name)}>Edit</button>
                <button className="button secondary cycle-delete" aria-label={`Delete cycle ${cycle.name}`} onClick={() => remove(cycle.name)}>Delete</button>
              </div>}
            </li>
          ))}
        </ul>
      )}
      {(editing === "" || selected) && (
        <CycleSetup cycles={cycles} cycle={selected} onSave={save} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}
