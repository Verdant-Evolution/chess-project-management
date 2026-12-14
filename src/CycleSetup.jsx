import Dialog from "./Dialog.jsx";
import React, { useLayoutEffect, useRef, useState } from "react";
import { cycleWeeks } from "./plannerData.js";

export default function CycleSetup({ cycle, cycles, onSave, onClose }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    dialog.current.showModal();
  }, []);
  const [start, setStart] = useState(cycle?.start ?? "");
  const [firstWeek, setFirstWeek] = useState(cycle?.firstWeek ?? "");
  const [count, setCount] = useState(cycle?.weekCount ?? "");
  const [studies, setStudies] = useState(cycle?.machineWeeks ?? []);
  const [error, setError] = useState("");
  const weekCount = Number(count);
  const validCount =
    Number.isInteger(weekCount) && weekCount > 0 && weekCount <= 520;
  const calendar = {
    start,
    firstWeek,
    weekCount,
    machineWeeks: studies.filter((index) => index <= weekCount),
  };
  const weeks =
    validCount && firstWeek >= start ? cycleWeeks(calendar).slice(1) : [];

  return (
    <Dialog
      ref={dialog}
      className="project-dialog cycle-dialog"
      aria-labelledby="cycle-dialog-title"
      onClose={onClose}
    >
      <form
        className="cycle-form"
        onSubmit={(event) => {
          event.preventDefault();
          const name = event.currentTarget.elements.cycleName.value.trim();
          if (
            !name ||
            cycles.some(
              (c) =>
                c.name !== cycle?.name &&
                c.name.toLowerCase() === name.toLowerCase(),
            )
          ) {
            setError("Enter a unique cycle name.");
            return;
          }
          if (cycle) {
            const unavailable = (index) =>
              index > weekCount || calendar.machineWeeks.includes(index);
            for (const schedule of cycle.schedules) {
              const booked = schedule.entries.find((entry) =>
                unavailable(entry.week),
              );
              const noted = Object.entries(schedule.openNotes || {}).flatMap(
                ([beam, slots]) =>
                  Object.entries(slots)
                    .filter(
                      ([index, notes]) =>
                        unavailable(Number(index)) &&
                        Object.values(notes).some(Boolean),
                    )
                    .map(([index]) => ({ beam, week: Number(index) })),
              )[0];
              const conflict = booked || noted;
              if (conflict) {
                const date = cycleWeeks(cycle)[conflict.week]?.date;
                const label =
                  schedule.id === cycle.current
                    ? "Current schedule"
                    : schedule.name;
                setError(
                  `${label} has ${booked ? "a booking" : "planning notes"} on ${conflict.beam} for ${date}. ${booked ? "Move or remove the booking" : "Move or clear the notes"} before making that week unavailable.`,
                );
                return;
              }
            }
          }
          dialog.current.close();
          onSave(name, calendar);
        }}
      >
        <h2 id="cycle-dialog-title">
          {cycle
            ? (cycle.start ? "Edit cycle " : "Set up cycle ") + cycle.name
            : "New cycle"}
        </h2>
        <label>
          Cycle name
          <input
            name="cycleName"
            autoFocus
            maxLength={40}
            required
            defaultValue={cycle?.name ?? ""}
            placeholder="e.g. 2027-2"
          />
        </label>
        <label>
          Alignment date
          <input
            type="date"
            name="start"
            required
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <label>
          First week starts
          <input
            type="date"
            name="firstWeek"
            min={start}
            required
            value={firstWeek}
            onChange={(e) => setFirstWeek(e.target.value)}
          />
        </label>
        <label>
          Number of weeks
          <input
            type="number"
            name="weekCount"
            min={1}
            max={520}
            step={1}
            required
            aria-describedby="cycle-week-help"
            value={count}
            onChange={(e) => setCount(e.target.value)}
          />
        </label>
        <p id="cycle-week-help">
          Count from the first week, including down weeks. Alignment is
          listed separately.
        </p>
        {weeks.length > 0 && (
          <fieldset className="machine-weeks">
            <legend>Down weeks (optional)</legend>
            <p>Select any weeks when beamtime is unavailable.</p>
            <div>
              {weeks.map((week) => (
                <label key={week.index}>
                  <input
                    type="checkbox"
                    checked={calendar.machineWeeks.includes(week.index)}
                    onChange={(e) =>
                      setStudies(
                        e.target.checked
                          ? [...studies, week.index]
                          : studies.filter((index) => index !== week.index),
                      )
                    }
                  />
                  Week {week.index} · {week.date}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {cycle?.start && (
          <p>
            Changing dates shifts bookings and notes with their calendar week
            across every schedule in this cycle.
          </p>
        )}
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="dialog-actions">
          <button
            type="button"
            className="button secondary"
            onClick={() => dialog.current.close()}
          >
            Cancel
          </button>
          <button className="button primary">
            {cycle ? "Save calendar" : "Create cycle"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
