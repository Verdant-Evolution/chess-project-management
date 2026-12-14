import PageHeading from "./PageHeading.jsx";
import { ConfirmationDialog } from "./Dialog.jsx";
import React, { useState } from "react";
import CycleSetup from "./CycleSetup.jsx";
import { formatDate } from "./data.js";
import { newCycle } from "./plannerData.js";

export default function CycleManagement({ cycles, setCycles, updateCycleReferences, admin }) {
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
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
    if (!admin) return;
    setCycles(items => items.filter(cycle => cycle.name !== name));
    updateCycleReferences(name, null);
  }

  return (
    <section className="cycle-management centered-page">
      <div className="section-toolbar">
        <PageHeading>Manage cycles</PageHeading>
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
                <button className="text-action" aria-label={`Edit cycle ${cycle.name}`} onClick={() => setEditing(cycle.name)}>Edit</button>
                <button className="text-action destructive" aria-label={`Delete cycle ${cycle.name}`} aria-haspopup="dialog" onClick={() => setDeleting(cycle.name)}>Delete</button>
              </div>}
            </li>
          ))}
        </ul>
      )}
      {deleting && (
        <ConfirmationDialog destructive title={`Delete cycle ${deleting}?`} action="Delete cycle" onClose={() => setDeleting(null)} onConfirm={() => remove(deleting)}>
          This removes its schedules, bookings, planning notes, and project cycle flags. Projects are kept.
        </ConfirmationDialog>
      )}
      {(editing === "" || selected) && (
        <CycleSetup cycles={cycles} cycle={selected} onSave={save} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}
