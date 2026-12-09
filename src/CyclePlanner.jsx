import React, {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";
import {
  beams,
  cycleWeeks,
  newCycle,
  priorities,
  reservedNote,
} from "./plannerData.js";
import "./planner.css";

import { currentUser } from "./data.js";
import { supportList, detectorList } from "./portalLists.js";
import PrioritySelect from "./PrioritySelect.jsx";
import PlannerProjectEditor from "./PlannerProjectEditor.jsx";
import ScheduleTabs from "./ScheduleTabs.jsx";
import CycleSetup from "./CycleSetup.jsx";
import BookingDetails from "./BookingDetails.jsx";
import MobileSchedule from "./MobileSchedule.jsx";

const compact = window.matchMedia("(max-width: 780px)");
function watchWidth(listener) {
  compact.addEventListener("change", listener);
  return () => compact.removeEventListener("change", listener);
}
const priorityOf = (project) => project.priority || "Unassigned";
const isFlagged = (project, name) => project.slatedCycles?.includes(name);
const dragType = "application/x-chess-booking";

function PriorityBoard({ projects, cycles, updatePlanning, openEditor }) {
  return (
    <div className="priority-layout">
      <section className="plan-panel">
        <h2>
          Active projects <span className="count">{projects.length}</span>
        </h2>
        <div className="priority-grid column-labels">
          <span>Project</span>
          <span>Priority</span>
          <span>Slated cycle(s) · optional</span>
        </div>
        {priorities.map((priority) => {
          const group = projects.filter((p) => priorityOf(p) === priority);
          if (!group.length) return null;
          return (
            <section key={priority} data-priority={priority}>
              <h3 className="priority-heading">
                ● &nbsp;{priority}
                {priority !== "Unassigned" && " priority"}{" "}
                <small>{group.length}</small>
              </h3>
              {group.map((p) => (
                <div key={p.id} className="priority-row priority-grid">
                  <button
                    className="project-chip"
                    onClick={(e) => openEditor(p.id, e.currentTarget)}
                  >
                    <strong>MSN-C #{p.id}</strong>
                    <span>{p.name}</span>
                    {p.externalContact && (
                      <small>Contact: {p.externalContact}</small>
                    )}
                  </button>
                  <label className="priority-control">
                    <span className="phone-label">Priority</span>
                    <PrioritySelect
                      label={"Priority for MSN-C #" + p.id}
                      value={priority}
                      unassignedLabel="Not set"
                      onChange={(value) =>
                        updatePlanning(p.id, { priority: value })
                      }
                    />
                  </label>
                  <div className="cycle-tags">
                    <span className="phone-label">Slated cycles</span>
                    {(p.slatedCycles || []).map((name) => (
                      <button
                        key={name}
                        aria-label={"Remove " + name + " from project " + p.id}
                        onClick={() =>
                          updatePlanning(p.id, {
                            slatedCycles: p.slatedCycles.filter(
                              (c) => c !== name,
                            ),
                          })
                        }
                      >
                        {name} ×
                      </button>
                    ))}
                    {cycles.some((c) => !isFlagged(p, c.name)) && (
                      <select
                        className="add-tag"
                        aria-label={"Add cycle to project " + p.id}
                        value=""
                        onChange={(e) =>
                          updatePlanning(p.id, {
                            slatedCycles: [
                              ...(p.slatedCycles || []),
                              e.target.value,
                            ],
                          })
                        }
                      >
                        <option value="" disabled>
                          + Add cycle
                        </option>
                        {cycles
                          .filter((c) => !isFlagged(p, c.name))
                          .map((c) => (
                            <option key={c.name}>{c.name}</option>
                          ))}
                      </select>
                    )}
                  </div>
                </div>
              ))}
            </section>
          );
        })}
        {!projects.length && <p>No active projects to plan.</p>}
      </section>
      <aside>
        <a className="button primary" href="#/planner/schedule">
          Schedule Planner →
        </a>
        <p>Choose a cycle to schedule projects by beamline and week.</p>
      </aside>
    </div>
  );
}

function BookingCard({
  project,
  selection,
  onSelect,
  selected,
  flagged,
  location,
  onJump,
  openEditor,
}) {
  return (
    <button
      className="project-chip booking-card"
      data-priority={priorityOf(project)}
      id={selection.entryId ? "booking-" + selection.entryId : undefined}
      draggable
      aria-pressed={onJump ? undefined : selected}
      onClick={(event) => {
        if (onJump) onJump(event.currentTarget);
        else {
          onSelect(selected ? null : selection);
          openEditor(project.id, event.currentTarget);
        }
      }}
      onDragStart={(e) => {
        e.dataTransfer.setData(dragType, JSON.stringify(selection));
        e.dataTransfer.effectAllowed = selection.entryId ? "move" : "copy";
      }}
    >
      <strong>
        MSN-C #{project.id} · {priorityOf(project)}
      </strong>
      {flagged && <small>⚑ {flagged}</small>}
      {project.name}
      {location && <small className="booking-location">{location} ↗</small>}
    </button>
  );
}

function BeamSelector({ beam, setBeam }) {
  return (
    <div className="beam-selector" role="group" aria-label="Beamline">
      {Object.keys(beams).map((name) => (
        <button
          key={name}
          aria-pressed={beam === name}
          onClick={() => setBeam(name)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

function BeamAgenda({
  choices,
  openEditor,
  weeks,
  beam,
  setBeam,
  cycle,
  schedule,
  projects,
  selection,
  select,
  place,
  edit,
  editOpen,
  remove,
}) {
  const fields = beams[beam];
  const activeProjects = projects.filter((project) => project.active);
  const [dragWeek, setDragWeek] = useState(null);
  return (
    <section className="plan-panel beam-panel">
      <div className="beam-table-heading">
        <BeamSelector beam={beam} setBeam={setBeam} />
        <h2>
          <span className="sr-only">{beam} schedule · </span>Cycle {cycle.name}
        </h2>
      </div>
      <div className="beam-weeks" aria-label={beam + " weekly schedule"}>
        {weeks.map((week) => {
          const context = beam + " week " + week.label;
          const entries = schedule.entries.filter(
            (entry) => entry.beam === beam && entry.week === week.index,
          );
          const candidates = activeProjects.filter(
            (project) =>
              !entries.some((entry) => entry.projectId === project.id),
          );
          return (
            <section
              className={"agenda-week" + (week.bookable ? "" : " reserved")}
              key={beam + week.index}
              data-drag-over={dragWeek === week.index || undefined}
              onDragOver={(event) => {
                if (
                  week.bookable &&
                  event.dataTransfer.types.includes(dragType)
                ) {
                  event.preventDefault();
                  setDragWeek(week.index);
                }
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                  setDragWeek(null);
              }}
              onDrop={(event) => {
                setDragWeek(null);
                if (
                  !week.bookable ||
                  !event.dataTransfer.types.includes(dragType)
                )
                  return;
                event.preventDefault();
                try {
                  place(
                    JSON.parse(event.dataTransfer.getData(dragType)),
                    beam,
                    week.index,
                  );
                } catch {
                  /* Ignore unrelated drops. */
                }
              }}
            >
              <header className="agenda-date">
                <h3>{week.bookable ? "Week " + week.label : week.label}</h3>
                <span>{week.date}</span>
              </header>
              {!week.bookable ? (
                <p className="reserved-note">
                  {reservedNote(cycle, beam, week)}
                </p>
              ) : (
                <div className="week-bookings">
                  {entries.map((entry) => {
                    const project = projects.find(
                      (p) => p.id === entry.projectId,
                    );
                    if (!project) return null;
                    const detector = entry.notes.Detector;
                    const detectorName =
                      choices.Detector.items.find(
                        (item) => item.id === detector?.detectorId,
                      )?.name ||
                      detector?.name ||
                      (typeof detector === "string" ? detector : "");
                    const person = entry.notes["PI/Point Person"];
                    return (
                      <article className="agenda-booking" key={entry.id}>
                        <BookingCard
                          project={project}
                          selection={{
                            projectId: project.id,
                            entryId: entry.id,
                          }}
                          selected={selection?.entryId === entry.id}
                          onSelect={select}
                          openEditor={openEditor}
                        />
                        {(detectorName || person) && (
                          <dl className="booking-facts">
                            {detectorName && (
                              <div>
                                <dt>Detector</dt>
                                <dd>{detectorName}</dd>
                              </div>
                            )}
                            {person && (
                              <div>
                                <dt>Point person</dt>
                                <dd>{person}</dd>
                              </div>
                            )}
                          </dl>
                        )}
                        <BookingDetails
                          choices={choices}
                          fields={fields}
                          project={project}
                          notes={entry.notes}
                          title="Booking details"
                          context={
                            "project " + entry.projectId + " in " + context
                          }
                          update={(field, value) => edit(entry, field, value)}
                        />
                        <button
                          className="remove-booking"
                          aria-label={
                            "Remove project " + project.id + " from " + context
                          }
                          onClick={() => remove(entry.id)}
                        >
                          Remove
                        </button>
                      </article>
                    );
                  })}
                  <div className="agenda-placement">
                    {selection ? (
                      <button
                        className="place-project"
                        aria-label={"Place selected project in " + context}
                        onClick={() => place(selection, beam, week.index)}
                      >
                        Place selected project here
                      </button>
                    ) : (
                      <label className="place-project">
                        <span aria-hidden="true">
                          {candidates.length
                            ? "+ Add project"
                            : "No more active projects"}
                        </span>
                        <select
                          aria-label={"Add project to " + context}
                          value=""
                          disabled={!candidates.length}
                          onChange={(event) =>
                            place(
                              { projectId: Number(event.target.value) },
                              beam,
                              week.index,
                            )
                          }
                        >
                          <option value="" disabled>
                            Choose a project
                          </option>
                          {candidates.map((p) => (
                            <option key={p.id} value={p.id}>
                              #{p.id} · {p.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </div>
                  {!entries.length && (
                    <BookingDetails
                      choices={choices}
                      fields={fields}
                      notes={schedule.openNotes?.[beam]?.[week.index]}
                      title="Week details"
                      context={"open slot in " + context}
                      update={(field, value) =>
                        editOpen(beam, week.index, field, value)
                      }
                    />
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </section>
  );
}

function Schedule({
  support,
  detectors,
  updatePlanning,
  projects,
  cycles,
  setCycles,
  mobile,
  openEditor,
  updateCycleReferences,
}) {
  const supportChoices = { items: support.items, idField: supportList.idField };
  const choices = {
    "Primary CHESS Support": supportChoices,
    "Secondary CHESS Support": supportChoices,
    Detector: { items: detectors.items, idField: detectorList.idField },
  };
  const [beam, setBeam] = useState("ID1A3");
  const [cycleName, setCycleName] = useState(cycles[0]?.name ?? "");
  const [tab, setTab] = useState("");
  const [picked, select] = useState(null);
  const selection =
    picked &&
    projects.some(
      (p) => p.id === picked.projectId && (p.active || picked.entryId),
    )
      ? picked
      : null;
  const [sort, setSort] = useState("flag");
  const [formMode, setFormMode] = useState(null);
  const admin = currentUser.id === "kelly-nygren";
  const [message, setMessage] = useState("");
  const messageTimer = useRef(null);
  const cycleActions = useRef(null);
  useEffect(() => () => window.clearTimeout(messageTimer.current), []);
  function announce(text) {
    window.clearTimeout(messageTimer.current);
    setMessage(text);
    if (text)
      messageTimer.current = window.setTimeout(() => setMessage(""), 5000);
  }
  const cycle = cycles.find((c) => c.name === cycleName);
  const createForm = (
    <CycleSetup
      key="create"
      cycles={cycles}
      onCancel={cycle ? closeForm : undefined}
      onSave={(name, calendar) => {
        setCycles((items) => [...items, newCycle(name, calendar)]);
        chooseCycle(name);
      }}
    />
  );
  if (!cycle)
    return (
      <>
        <p>No cycles to plan.</p>
        {createForm}
      </>
    );
  const schedule =
    cycle.schedules.find((s) => s.id === tab) ||
    cycle.schedules.find((s) => s.id === cycle.current);
  const weeks = cycleWeeks(cycle);
  const locations = new Map();
  for (const entry of schedule.entries) {
    const bookings = locations.get(entry.projectId) || [];
    bookings.push(entry);
    locations.set(entry.projectId, bookings);
  }
  const active = projects.filter((p) => p.active);
  const sorted = active.sort((a, b) => {
    const flagOrder =
      Number(!!isFlagged(b, cycleName)) - Number(!!isFlagged(a, cycleName));
    const rank = (p) => (priorities.indexOf(priorityOf(p)) + 3) % 4;
    return (sort === "flag" && flagOrder) || rank(a) - rank(b) || a.id - b.id;
  });

  const toSchedule = sorted.filter((project) => !locations.has(project.id));
  const scheduled = sorted.filter((project) => locations.has(project.id));

  function paletteCard(project) {
    return (
      <BookingCard
        key={project.id}
        project={project}
        selection={{ projectId: project.id }}
        onSelect={select}
        openEditor={openEditor}
        selected={selection?.projectId === project.id && !selection.entryId}
        flagged={isFlagged(project, cycleName) && cycleName}
      />
    );
  }

  function jumpToBooking(entry, trigger) {
    // Mount the destination beamline before finding its booking.
    flushSync(() => {
      openEditor(entry.projectId, trigger);
      setBeam(entry.beam);
      select(null);
    });
    const target = document.getElementById("booking-" + entry.id);
    if (!target) return;
    const week = target.closest("details.week-card");
    if (week) week.open = true;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // The editor receives keyboard focus while the booking is brought into view.
    target.scrollIntoView({
      block: "center",
      inline: "nearest",
      behavior: reducedMotion ? "instant" : "smooth",
    });
    const ring = "inset 0 0 0 3px var(--action)";
    target
      .getAnimations()
      .filter((a) => a.id === "booking-highlight")
      .forEach((a) => a.cancel());
    target.animate(
      reducedMotion
        ? [{ boxShadow: ring }, { boxShadow: ring }]
        : [
            { boxShadow: ring },
            { boxShadow: ring, offset: 0.65 },
            { boxShadow: "inset 0 0 0 0 transparent" },
          ],
      { id: "booking-highlight", duration: 1800, easing: "ease-out" },
    );
  }

  const scheduledList = scheduled.length > 0 && (
    <details className="scheduled-projects">
      <summary>Scheduled ({scheduled.length})</summary>
      {scheduled.map((project) => (
        <div key={project.id} className="scheduled-project">
          {locations.get(project.id).map((entry) => (
            <BookingCard
              key={entry.id}
              project={project}
              selection={{ projectId: project.id }}
              flagged={isFlagged(project, cycleName) && cycleName}
              location={entry.beam + " · Week " + weeks[entry.week].label}
              onJump={(trigger) => jumpToBooking(entry, trigger)}
            />
          ))}
        </div>
      ))}
    </details>
  );
  function changeCycle(transform) {
    setCycles((items) =>
      items.map((c) => (c.name === cycleName ? transform(c) : c)),
    );
  }
  function changeSchedule(transform) {
    changeCycle((c) => ({
      ...c,
      schedules: c.schedules.map((s) =>
        s.id === schedule.id ? transform(s) : s,
      ),
    }));
  }
  function changeEntries(transform) {
    changeSchedule((s) => ({ ...s, entries: transform(s.entries) }));
  }
  function editOpen(beam, week, field, value) {
    changeSchedule((s) => {
      const weeks = s.openNotes?.[beam] || {};
      return {
        ...s,
        openNotes: {
          ...s.openNotes,
          [beam]: {
            ...weeks,
            [week]: { ...weeks[week], [field]: value },
          },
        },
      };
    });
  }
  function changeTab(id) {
    setTab(id);
    select(null);
    announce("");
  }
  function chooseCycle(name) {
    setCycleName(name);
    changeTab("");
    setFormMode(null);
  }
  function closeForm() {
    setFormMode(null);
    cycleActions.current?.focus();
  }
  function saveCycle(name, calendar) {
    changeCycle((c) => ({ ...c, ...calendar, name }));
    if (name !== cycleName) updateCycleReferences(cycleName, name);
    setCycleName(name);
    setFormMode(null);
    announce("Cycle updated.");
  }
  function deleteCycle() {
    if (
      !admin ||
      !window.confirm(
        `Delete cycle ${cycleName}? This removes its current schedule, all alternatives, bookings, planning notes, and project cycle flags. Projects are kept. This cannot be undone.`,
      )
    )
      return;
    setCycles((items) => items.filter((c) => c.name !== cycleName));
    updateCycleReferences(cycleName, null);
    chooseCycle(cycles.find((c) => c.name !== cycleName)?.name ?? "");
  }
  function copySchedule() {
    const id = crypto.randomUUID();
    changeCycle((c) => ({
      ...c,
      nextNumber: c.nextNumber + 1,
      schedules: [
        ...c.schedules,
        {
          ...structuredClone(schedule),
          id,
          name: "Alternative schedule #" + c.nextNumber,
        },
      ],
    }));
    changeTab(id);
  }
  function place(item, beam, week) {
    const source =
      item?.entryId && schedule.entries.find((e) => e.id === item.entryId);
    if (
      !item ||
      (item.entryId ? !source : !active.some((p) => p.id === item.projectId))
    )
      return;
    if (
      schedule.entries.some(
        (e) =>
          e.projectId === item.projectId &&
          e.beam === beam &&
          e.week === week &&
          e.id !== item.entryId,
      )
    ) {
      announce("That project is already in this week.");
      return;
    }
    const project = projects.find((p) => p.id === item.projectId);
    const entry = source || {
      id: crypto.randomUUID(),
      projectId: project.id,
      notes: {
        "PI/Point Person": project.externalContact || "",
      },
    };
    changeSchedule((s) => {
      const weeks = { ...s.openNotes?.[beam] };
      const notes = { ...entry.notes, ...weeks[week] };
      delete weeks[week];
      return {
        ...s,
        openNotes: { ...s.openNotes, [beam]: weeks },
        entries: [
          ...s.entries.filter((e) => e.id !== entry.id),
          { ...entry, notes, beam, week },
        ],
      };
    });
    select(null);
    announce("Placed MSN-C #" + project.id + " on " + beam + ".");
  }
  function edit(entry, field, value) {
    if (field === "Sample Status") {
      updatePlanning(entry.projectId, { sample: value });
      return;
    }
    const id = entry.id;
    changeEntries((entries) =>
      entries.map((e) =>
        e.id === id ? { ...e, notes: { ...e.notes, [field]: value } } : e,
      ),
    );
  }
  function remove(id) {
    changeEntries((entries) => entries.filter((e) => e.id !== id));
    select(null);
    announce("Booking removed.");
  }
  return (
    <>
      <div className="cycle-controls">
        <label>
          Cycle to plan
          <select
            value={cycleName}
            onChange={(e) => chooseCycle(e.target.value)}
          >
            {cycles.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
        </label>
        <button
          ref={cycleActions}
          type="button"
          className="cycle-action-trigger"
          popoverTarget="cycle-action-list"
        >
          Cycle actions
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        <div
          id="cycle-action-list"
          popover="auto"
          className="cycle-action-list"
        >
          <button
            onClick={() => setFormMode("add")}
            popoverTarget="cycle-action-list"
            popoverTargetAction="hide"
          >
            Add cycle
          </button>
          {admin && cycle.start && (
            <button
              onClick={() => setFormMode("edit")}
              popoverTarget="cycle-action-list"
              popoverTargetAction="hide"
            >
              Edit cycle
            </button>
          )}
          {admin && (
            <button
              className="danger"
              onClick={deleteCycle}
              popoverTarget="cycle-action-list"
              popoverTargetAction="hide"
            >
              Delete cycle
            </button>
          )}
        </div>
      </div>
      {formMode === "add" && createForm}
      {admin && formMode !== "add" && (formMode === "edit" || !cycle.start) && (
        <CycleSetup
          key={"edit-" + cycle.name}
          cycle={cycle}
          cycles={cycles}
          onSave={saveCycle}
          onCancel={cycle.start ? closeForm : undefined}
        />
      )}
      <ScheduleTabs
        key={cycle.name}
        {...{ cycle, schedule, mobile }}
        onSelect={changeTab}
        onCopy={copySchedule}
        onRename={(id, name) => {
          changeCycle((c) => ({
            ...c,
            schedules: c.schedules.map((s) =>
              s.id === id ? { ...s, name } : s,
            ),
          }));
          announce("Schedule renamed to " + name + ".");
        }}
      >
        {schedule.id !== cycle.current && (
          <div className="alternative-actions">
            <button
              className="button secondary"
              onClick={() => {
                changeCycle((c) => ({ ...c, current: schedule.id }));
                announce("Current schedule updated.");
              }}
            >
              Make current
            </button>
            <button
              className="text-action"
              onClick={() => {
                if (
                  !window.confirm(
                    "Delete " + schedule.name + " from " + cycleName + "?",
                  )
                )
                  return;
                changeCycle((c) => ({
                  ...c,
                  schedules: c.schedules.filter((s) => s.id !== schedule.id),
                }));
                changeTab("");
              }}
            >
              Delete alternative
            </button>
          </div>
        )}
      </ScheduleTabs>
      <p role="status" className="plan-status">
        {message}
      </p>
      {mobile && cycle.start && <BeamSelector beam={beam} setBeam={setBeam} />}
      {!cycle.start ? null : mobile ? (
        <MobileSchedule
          choices={choices}
          openEditor={openEditor}
          key={cycleName + "/" + schedule.id}
          {...{
            weeks,
            beam,
            cycle,
            schedule,
            projects,
            place,
            edit,
            editOpen,
            remove,
          }}
          toSchedule={toSchedule}
          scheduled={scheduled}
          scheduledList={scheduledList}
        />
      ) : (
        <div className="schedule-layout">
          <aside className="plan-panel project-palette">
            <h2>
              Active projects <span className="count">{active.length}</span>
            </h2>
            <fieldset className="palette-sort">
              <legend>Sort by</legend>
              <div className="sort-options">
                {[
                  ["flag", `Flagged for ${cycleName}`],
                  ["priority", "Priority"],
                ].map(([value, label]) => (
                  <label key={value}>
                    <input
                      className="sr-only"
                      type="radio"
                      name="project-sort"
                      value={value}
                      checked={sort === value}
                      onChange={() => setSort(value)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div
              className="palette-project-list"
              role="region"
              aria-label="Active project list"
              tabIndex={0}
            >
              <section className="unscheduled-projects">
                <h3>
                  To schedule <span>{toSchedule.length}</span>
                </h3>
                {toSchedule.map(paletteCard)}
                {!toSchedule.length && (
                  <p>
                    {active.length
                      ? "All active projects are scheduled."
                      : "No active projects."}
                  </p>
                )}
              </section>
              {scheduledList}
            </div>
          </aside>
          <BeamAgenda
            choices={choices}
            openEditor={openEditor}
            weeks={weeks}
            setBeam={setBeam}
            {...{
              beam,
              cycle,
              schedule,
              projects,
              selection,
              select,
              place,
              editOpen,
            }}
            edit={edit}
            remove={remove}
          />
        </div>
      )}
    </>
  );
}

export default function CyclePlanner({
  support,
  detectors,
  scheduleView,
  projects,
  cycles,
  setCycles,
  updatePlanning,
  updateCycleReferences,
}) {
  const [editingId, setEditingId] = useState(null);
  const trigger = useRef(null);
  const project = projects.find((p) => p.id === editingId);
  function openEditor(id, element) {
    trigger.current = element;
    setEditingId(id);
  }
  function closeEditor() {
    setEditingId(null);
    requestAnimationFrame(() =>
      (trigger.current?.isConnected
        ? trigger.current
        : document.getElementById("main-content")
      )?.focus({ preventScroll: true }),
    );
  }
  const mobile = useSyncExternalStore(watchWidth, () => compact.matches);
  return (
    <div className="cycle-planner">
      <a className="back-link" href={scheduleView ? "#/planner" : "#/"}>
        ‹ &nbsp; Back to {scheduleView ? "cycle planner" : "projects"}
      </a>
      <div className="eyebrow">
        {scheduleView ? "Beamtime Cycle Planner" : "MSN-C"}
      </div>
      <h1>{scheduleView ? "Schedule Planner" : "Beamtime Cycle Planner"}</h1>
      <p className="page-subtitle">
        {scheduleView
          ? mobile
            ? "Open a week to add projects or edit planning notes."
            : "Drag a project into a week, or choose Add project in that week."
          : "Set project priorities and choose a CHESS run cycle to plan."}
      </p>
      {scheduleView ? (
        <Schedule
          support={support}
          detectors={detectors}
          updatePlanning={updatePlanning}
          {...{
            projects,
            cycles,
            setCycles,
            mobile,
            openEditor,
            updateCycleReferences,
          }}
        />
      ) : (
        <PriorityBoard
          projects={projects.filter((p) => p.active)}
          {...{ cycles, updatePlanning, openEditor }}
        />
      )}
      {project && (
        <PlannerProjectEditor
          key={project.id}
          project={project}
          projects={projects}
          onSave={updatePlanning}
          onClose={closeEditor}
        />
      )}
    </div>
  );
}
