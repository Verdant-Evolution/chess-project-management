import React from "react";
import { beams, reservedNote } from "./plannerData.js";
import BookingDetails from "./BookingDetails.jsx";

export default function MobileSchedule({
  choices,
  openEditor,
  weeks,
  beam,
  cycle,
  schedule,
  projects,
  toSchedule,
  scheduled,
  scheduledList,
  place,
  edit,
  editOpen,
  remove,
}) {
  return (
    <section className="mobile-agenda">
      <p className="mobile-workload">
        <strong>{toSchedule.length} to schedule</strong> · {scheduled.length}{" "}
        scheduled
      </p>
      {scheduledList}
      {weeks.map((week) => {
        const context = beam + " week " + week.label;
        const entries = schedule.entries.filter(
          (entry) => entry.beam === beam && entry.week === week.index,
        );
        if (!week.bookable)
          return (
            <section className="reserved-week" key={week.index}>
              <h3>{week.label}</h3>
              <span>{week.date}</span>
              {reservedNote(cycle, beam, week) && (
                <p>{reservedNote(cycle, beam, week)}</p>
              )}
            </section>
          );
        const repeatBookings = scheduled.filter(
          (p) => !entries.some((entry) => entry.projectId === p.id),
        );
        const hasCandidates = toSchedule.length + repeatBookings.length > 0;
        return (
          <details className="week-card" key={beam + week.index}>
            <summary>
              <span className="week-heading">
                <strong>Week {week.label}</strong>
                <span>{week.date}</span>
              </span>
              <span className="week-preview">
                {entries.length
                  ? entries
                      .map(
                        (entry) =>
                          projects.find((p) => p.id === entry.projectId)
                            ?.name || "MSN-C #" + entry.projectId,
                      )
                      .join(" · ")
                  : "Open"}
              </span>
            </summary>
            <div className="week-body">
              {entries.map((entry) => {
                const project = projects.find((p) => p.id === entry.projectId);
                return (
                  <article
                    className="mobile-booking"
                    key={entry.id}
                    data-priority={project?.priority}
                  >
                    <h4>
                      <button
                        className="mobile-project-title"
                        id={"booking-" + entry.id}
                        onClick={(e) =>
                          openEditor(entry.projectId, e.currentTarget)
                        }
                      >
                        {project?.name || "Project"}
                      </button>
                    </h4>
                    <small>
                      MSN-C #{entry.projectId} ·{" "}
                      {project?.priority || "Unassigned"}
                    </small>
                    <BookingDetails
                      choices={choices}
                      fields={beams[beam]}
                      project={project}
                      notes={entry.notes}
                      context={"project " + entry.projectId + " in " + context}
                      update={(field, value) => edit(entry, field, value)}
                    />
                    <div className="booking-actions">
                      <select
                        aria-label={"Move project " + entry.projectId}
                        value=""
                        onChange={(e) => {
                          const [target, index] = e.target.value.split("/");
                          place(
                            { projectId: entry.projectId, entryId: entry.id },
                            target,
                            Number(index),
                          );
                        }}
                      >
                        <option disabled value="">
                          Move to…
                        </option>
                        {Object.keys(beams).map((target) => (
                          <optgroup key={target} label={target}>
                            {weeks
                              .filter((w) => w.bookable)
                              .map((w) => (
                                <option
                                  key={w.index}
                                  value={target + "/" + w.index}
                                  disabled={schedule.entries.some(
                                    (e) =>
                                      e.projectId === entry.projectId &&
                                      e.beam === target &&
                                      e.week === w.index,
                                  )}
                                >
                                  {target} · Week {w.label} · {w.date}
                                </option>
                              ))}
                          </optgroup>
                        ))}
                      </select>
                      <button
                        className="text-action"
                        onClick={() => remove(entry.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </article>
                );
              })}
              {!entries.length && (
                <BookingDetails
                  choices={choices}
                  context={"open slot in " + context}
                  fields={beams[beam]}
                  notes={schedule.openNotes?.[beam]?.[week.index]}
                  update={(field, value) =>
                    editOpen(beam, week.index, field, value)
                  }
                />
              )}
              <select
                className="week-add"
                aria-label={"Add project to " + context}
                value=""
                disabled={!hasCandidates}
                onChange={(e) =>
                  place({ projectId: Number(e.target.value) }, beam, week.index)
                }
              >
                <option disabled value="">
                  {hasCandidates ? "+ Add project" : "No more active projects"}
                </option>
                {[
                  ["To schedule", toSchedule],
                  ["Already scheduled", repeatBookings],
                ].map(
                  ([label, options]) =>
                    options.length > 0 && (
                      <optgroup key={label} label={label}>
                        {options.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.slatedCycles?.includes(cycle.name) ? "⚑ " : ""}#
                            {p.id} · {p.name}
                          </option>
                        ))}
                      </optgroup>
                    ),
                )}
              </select>
            </div>
          </details>
        );
      })}
    </section>
  );
}
