import Icon from "./Icon.jsx";
import SelectWidth from "./SelectWidth.jsx";
import PageHeading from "./PageHeading.jsx";
import { ConfirmationDialog } from "./Dialog.jsx";
import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";
import {
  beams,
  beamModes,
  programSponsors,
  cycleWeeks,
  newCycle,
  nextAlternativeName,
  priorities,
  reservedNote,
  updateNote,
} from "./plannerData.js";
import "./planner.css";
import { scheduleLines, linkedRange } from "./scheduleLines.js";

import { supportList, detectorList } from "./portalLists.js";
import PrioritySelect from "./PrioritySelect.jsx";
import PlannerProjectEditor from "./PlannerProjectEditor.jsx";
import ScheduleTabs from "./ScheduleTabs.jsx";
import CycleSetup from "./CycleSetup.jsx";
import BookingCells from "./BookingCells.jsx";
import { sampleStatuses } from "./SampleStatusSelect.jsx";
import MoveBooking from "./MoveBooking.jsx";

const compact = window.matchMedia("(max-width: 780px)");
function watchWidth(listener) {
  compact.addEventListener("change", listener);
  return () => compact.removeEventListener("change", listener);
}
const priorityOf = (project) => project.priority || "Unassigned";
const isFlagged = (project, name) => project.slatedCycles?.includes(name);
const dragType = "application/x-chess-booking";

function SlatedCycles({ project, cycles, onChange }) {
  const menuId = useId();
  const menu = useRef(null);
  const controls = useRef(null);
  const names = cycles.map(cycle => cycle.name);
  const assigned = [...new Set(project.slatedCycles ?? [])].filter(name => names.includes(name));
  const available = names.filter(name => !assigned.includes(name));

  function update(next) {
    menu.current?.hidePopover();
    flushSync(() => onChange(next));
    const group = controls.current;
    (group.querySelector(".add-tag") ?? group.querySelector("button"))?.focus({ preventScroll: true });
  }

  return (
    <div className="cycle-tags" ref={controls} role="group" aria-label={`Slated cycles for project ${project.id}`}>
      <span className="phone-label">Slated cycles</span>
      {assigned.map(name => (
        <button key={name} type="button" className="cycle-tag" aria-label={`Remove ${name} from project ${project.id}`}
          onClick={() => update(assigned.filter(cycle => cycle !== name))}>
          {name} ×
        </button>
      ))}
      {available.length > 0 && (
        <>
          <button type="button" className="text-action add-tag" popoverTarget={menuId}
            aria-label={`Add cycle to project ${project.id}`}>
            <Icon name="plus" size={14} /> Add cycle
          </button>
          <div className="dropdown-menu available-cycles" popover="auto" id={menuId} ref={menu}
            role="group" aria-label="Available cycles">
            {available.map(name => (
              <button key={name} type="button" onClick={() => update([...assigned, name])}>{name}</button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function PriorityBoard({
  projects,
  cycles,
  updatePlanning,
  openEditor,
  createCycle,
}) {
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState("");
  return (
    <div className="priority-layout">
      <section className="plan-panel">
        <h2>
          Active projects <span className="count">{projects.length}</span>
        </h2>
        <div className="priority-grid column-labels">
          <span>Project</span>
          <span>Contact</span>
          <span>Priority</span>
          <span>Slated cycles</span>
        </div>
        {priorities.map((priority) => {
          const group = projects.filter((p) => priorityOf(p) === priority);
          if (!group.length) return null;
          return (
            <section key={priority} data-priority={priority}>
              <h3 className="priority-heading">
                ● &nbsp;{priority}
                {priority !== "Unassigned" && " priority"}{" "}
                <small>{group.length} {group.length === 1 ? "project" : "projects"}</small>
              </h3>
              {group.map((p) => (
                <div key={p.id} className="priority-row priority-grid">
                  <button
                    className="project-chip"
                    onClick={(e) => openEditor(p.id, e.currentTarget)}
                  >
                    <strong>MSN-C #{p.id}</strong>
                    <span>{p.name}</span>
                  </button>
                  <div className="priority-contact" role="group" aria-label="Contact">
                    <span className="phone-label" aria-hidden="true">Contact</span>
                    <span>{p.externalContact?.trim() || "Not set"}</span>
                  </div>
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
                  <SlatedCycles
                    project={p}
                    cycles={cycles}
                    onChange={slatedCycles => updatePlanning(p.id, { slatedCycles })}
                  />
                </div>
              ))}
            </section>
          );
        })}
        {!projects.length && <p>No active projects to plan.</p>}
      </section>
      <aside>
        <a className="button primary" href="#/planner/schedule">
          Schedule Planner <Icon name="arrow" size={16} />
        </a>
        <p>Choose a cycle to schedule projects by beamline and week.</p>
        <button
          className="button secondary create-cycle"
          aria-haspopup="dialog"
          onClick={() => {
            setNotice("");
            setCreating(true);
          }}
        >
          Create cycle
        </button>
        <span role="status" className="cycle-created">
          {notice}
        </span>
        {creating && (
          <CycleSetup
            cycles={cycles}
            onClose={() => setCreating(false)}
            onSave={(name, calendar) => {
              createCycle(name, calendar);
              setNotice("Created cycle " + name + ".");
            }}
          />
        )}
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
  onReorder,
  onBookingDragStart,
  openEditor,
}) {
  return (
    <button
      className="project-chip booking-card"
      data-priority={priorityOf(project)}
      id={selection.entryId && !onJump ? "booking-" + selection.entryId : undefined}
      draggable
      title={onReorder ? "Drag to reorder, or use Alt + Up or Down" : undefined}
      aria-keyshortcuts={onReorder ? "Alt+ArrowUp Alt+ArrowDown" : undefined}
      onKeyDown={(event) => {
        if (onReorder && event.altKey && ["ArrowUp", "ArrowDown"].includes(event.key)) {
          event.preventDefault();
          onReorder(event.key === "ArrowUp" ? -1 : 1);
        }
      }}
      aria-pressed={onJump ? undefined : selected}
      onClick={(event) => {
        if (onJump) onJump(event.currentTarget);
        else {
          onSelect?.(selected ? null : selection);
          openEditor(project.id, event.currentTarget);
        }
      }}
      onDragStart={event => onBookingDragStart(event, selection)}
    >
      <strong>
        MSN-C #{project.id} · {priorityOf(project)}
      </strong>
      {flagged && <small>{flagged}</small>}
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

// Row-spanning week and date cells can also receive the drop.
function dropIndex(event) {
  const rows = event.currentTarget.rows;
  for (const row of rows) {
    const { top, height } = row.getBoundingClientRect();
    if (event.clientY < top + height / 2) return row.sectionRowIndex;
  }
  return rows.length;
}

function animateBookingDrop(table, commit) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    commit();
    return;
  }
  const cards = () => table.querySelectorAll(".booking-card");
  const before = new Map(Array.from(cards(), card => [card.id, card.getBoundingClientRect().top]));
  let movedId;
  flushSync(() => { movedId = commit(); });
  if (!movedId) return;

  const viewport = table.parentElement.getBoundingClientRect();
  for (const card of cards()) {
    for (const animation of card.getAnimations()) {
      if (animation.id === "booking-drop") animation.cancel();
    }
    const rect = card.getBoundingClientRect();
    if (rect.bottom < viewport.top || rect.top > viewport.bottom) continue;
    const landed = card.id === "booking-" + movedId;
    const previousTop = before.get(card.id);
    // Keep long moves local to the destination, including drops from the palette.
    const dy = previousTop == null ? -8 : Math.max(-96, Math.min(96, previousTop - rect.top));
    if (!landed && Math.abs(dy) < 1) continue;
    const from = { transform: `translateY(${dy}px)` };
    const to = { transform: "translateY(0)" };
    if (landed) {
      from.boxShadow = "inset 0 0 0 2px var(--action)";
      to.boxShadow = "inset 0 0 0 0 transparent";
    }
    card.animate([from, to], {
      id: "booking-drop",
      duration: landed ? 320 : 220,
      easing: "cubic-bezier(0.2, 0.7, 0.2, 1)",
    });
  }
}

function BeamScheduleTable({
  pinnedControls,
  mobile,
  toSchedule,
  scheduled,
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
  onUnschedule,
  onBookingDragStart,
  from,
  to,
  restore,
  onLink,
}) {
  const fields = beams[beam];
  const fieldOptions = {
    "Mono/White": beamModes,
    "Program Sponsor": programSponsors,
    "Sample Status": sampleStatuses,
  };
  for (const [field, resource] of Object.entries(choices)) {
    const labels = resource.items.filter(item => !item.retired).map(item => item.name);
    if (resource.onAdd) labels.push(`+ ${resource.config.addLabel}…`);
    fieldOptions[field] = labels;
  }
  const table = useRef(null);
  const beamHeading = useRef(null);
  useLayoutEffect(() => {
    const controls = pinnedControls.current;
    const heading = beamHeading.current;
    const grid = table.current;
    const columns = grid.tHead;
    const planner = grid.closest(".cycle-planner");
    // The horizontal scroller contains the real table header. Move that header
    // below the sticky beam controls as the document scrolls vertically.
    function alignColumns() {
      const offset = heading.getBoundingClientRect().bottom - grid.getBoundingClientRect().top;
      columns.style.transform = `translateY(${Math.max(0, Math.min(offset, grid.offsetHeight - columns.offsetHeight))}px)`;
    }
    const palette = planner.querySelector(".project-palette");
    function measure() {
      if (palette) palette.style.setProperty("--palette-height", palette.offsetHeight + "px");
      planner.style.setProperty("--schedule-controls-height", controls.offsetHeight + "px");
      planner.style.setProperty("--schedule-heading-height", (heading.offsetHeight + columns.offsetHeight) + "px");
      alignColumns();
    }
    measure();
    const observer = new ResizeObserver(measure);
    if (palette) observer.observe(palette);
    for (const element of [controls, heading, columns, grid, document.querySelector(".site-header")]) {
      observer.observe(element);
    }
    window.addEventListener("scroll", alignColumns, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", alignColumns);
      planner.style.removeProperty("--schedule-controls-height");
      planner.style.removeProperty("--schedule-heading-height");
    };
  }, [beam, mobile, pinnedControls]);
  const { groups, bounds } = scheduleLines(weeks, schedule, beam);
  const range = linkedRange(bounds, from, to ?? from);
  const linked = Boolean(range);
  useEffect(() => {
    if (restore && linked) {
      table.current?.querySelector("tr[data-linked]")?.scrollIntoView({ block: "center", inline: "nearest" });
    }
  }, [restore, linked, from, to, beam, cycle.name, schedule.id]);

  function targetFor(event) {
    if (event.target.closest("button, input, textarea, select, label, a, [contenteditable=true]")) return null;
    return event.target.closest("[data-link-target]")?.dataset.linkTarget;
  }
  useEffect(() => {
    if (!linked) return;
    function dismissOnClickAway(event) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      // Row whitespace handles replacement and Shift-selection in linkLine.
      if (table.current?.contains(target) && (target.closest("tr[data-linked]") || targetFor(event))) return;
      onLink(null);
    }
    document.addEventListener("click", dismissOnClickAway, true);
    return () => document.removeEventListener("click", dismissOnClickAway, true);
  }, [linked, onLink]);

  function linkLine(event) {
    const target = targetFor(event);
    if (!target) return;
    event.preventDefault();
    const anchor = event.shiftKey && linked ? from : target;
    onLink(anchor, target);
  }
  const [dropTarget, setDropTarget] = useState(null);
  useEffect(() => {
    const clear = () => setDropTarget(null);
    window.addEventListener("dragend", clear);
    return () => window.removeEventListener("dragend", clear);
  }, []);
  return (
    <section className="plan-panel beam-panel">
      <div ref={beamHeading} className="beam-table-heading">
        <BeamSelector beam={beam} setBeam={setBeam} />
        {from && !linked && <small role="status">The linked rows are unavailable.</small>}
      </div>
      <div
        key={beam}
        className="schedule-table-scroll"
        role="region"
        aria-label={beam + " schedule, scroll horizontally"}
        tabIndex={0}
      >
        <table ref={table} className="beam-schedule"
          onClick={linkLine}
          onMouseDown={event => {
            if (event.shiftKey && targetFor(event)) event.preventDefault();
          }}
          onKeyDown={event => {
            if (event.key === "Enter" && !event.repeat) linkLine(event);
            if (event.key === "Escape" && linked && targetFor(event)) onLink(null);
          }}
        >
          <caption className="sr-only">
            {beam} schedule for cycle {cycle.name}
          </caption>
          <thead>
            <tr>
              {["Week", "Date", "Project", ...fields].map((field) => (
                <th key={field} scope="col" data-field={field}>
                  {field.endsWith(" CHESS Support")
                    ? <>{field.split(" ")[0]} <br />CHESS Support</>
                    : field}
                  {fieldOptions[field] && (
                    <span className="schedule-option-measure" aria-hidden="true">
                      {fieldOptions[field].map((label, index) => <span key={index}>{label}</span>)}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          {groups.map(({ week, entries, first, last }) => {
            const context = beam + " week " + week.label;
            const weekTarget = "week:" + week.index;
            const fullWeek = linked && first >= range.first && last <= range.last;
            const repeatBookings = scheduled.filter(
              (project) =>
                !entries.some((entry) => entry.projectId === project.id),
            );
            const hasCandidates = toSchedule.length + repeatBookings.length > 0;
            const rows = entries.length && week.bookable ? entries : [null];
            const insertion = dropTarget?.week === week.index ? dropTarget.index : -1;
            return (
              <tbody
                className={"agenda-week" + (week.bookable ? "" : " reserved")}
                key={beam + week.index}
                data-linked-week={fullWeek || undefined}
                data-drop-empty={insertion >= 0 && !entries.length || undefined}
                onDragOver={(event) => {
                  if (
                    week.bookable &&
                    event.dataTransfer.types.includes(dragType)
                  ) {
                    event.preventDefault();
                    const index = dropIndex(event);
                    if (index !== insertion) setDropTarget({ week: week.index, index });
                  }
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget))
                    setDropTarget(null);
                }}
                onDrop={(event) => {
                  setDropTarget(null);
                  if (
                    !week.bookable ||
                    !event.dataTransfer.types.includes(dragType)
                  )
                    return;
                  event.preventDefault();
                  let item;
                  try {
                    item = JSON.parse(event.dataTransfer.getData(dragType));
                  } catch {
                    return;
                  }
                  if (item?.cycle !== cycle.name || item.schedule !== schedule.id) return;
                  const beforeId = entries[dropIndex(event)]?.id;
                  animateBookingDrop(event.currentTarget.closest("table"), () =>
                    place(item, beam, week.index, beforeId)
                  );
                }}
              >
                {rows.map((entry, index) => {
                  const project =
                    entry && projects.find((p) => p.id === entry.projectId);
                  function moveRow(offset) {
                    if (!entries[index + offset]) return;
                    const before = entries[offset < 0 ? index - 1 : index + 2];
                    place({ projectId: entry.projectId, entryId: entry.id }, beam, week.index, before?.id);
                  }
                  return (
                    <tr
                      key={entry?.id ?? "open"}
                      data-link-target={entry ? "booking:" + entry.id : weekTarget}
                      data-linked={linked && first + index >= range.first && first + index <= range.last || undefined}
                      data-drop-before={entry && index === insertion || undefined}
                      data-drop-after={entry && insertion === rows.length && index === rows.length - 1 || undefined}
                    >
                      {index === 0 && (
                        <>
                          <th
                            scope="rowgroup"
                            data-link-target={weekTarget}
                            rowSpan={rows.length}
                            aria-keyshortcuts="Enter Shift+Enter Escape"
                            tabIndex={0}
                          >
                            {week.bookable ? "Week " + week.label : week.label}
                            {rows.length > 1 && (
                              <small>{rows.length} projects</small>
                            )}
                          </th>
                          <td className="week-date" data-link-target={weekTarget} rowSpan={rows.length}>
                            {week.date}
                          </td>
                        </>
                      )}
                      {week.bookable ? (
                        <>
                          <td className="schedule-project-cell" tabIndex={entry ? 0 : undefined}
                            aria-keyshortcuts={entry ? "Enter Shift+Enter Escape" : undefined}>
                            {index === 0 && (
                              <div className="agenda-placement">
                                {!mobile && selection ? (
                                  <button
                                    className="place-project"
                                    aria-label={
                                      "Place selected project in " + context
                                    }
                                    onClick={() =>
                                      place(selection, beam, week.index)
                                    }
                                  >
                                    Place selected project here
                                  </button>
                                ) : (
                                  <label className="place-project">
                                    <span aria-hidden="true">
                                      {hasCandidates
                                        ? "+ Add project"
                                        : "No more active projects"}
                                    </span>
                                    <select
                                      aria-label={"Add project to " + context}
                                      value=""
                                      disabled={!hasCandidates}
                                      onChange={(event) =>
                                        place(
                                          {
                                            projectId: Number(
                                              event.target.value,
                                            ),
                                            repeatBooking: event.target.selectedOptions[0].hasAttribute("data-repeat"),
                                          },
                                          beam,
                                          week.index,
                                        )
                                      }
                                    >
                                      <option value="" disabled>
                                        Choose a project
                                      </option>
                                      {[
                                        ["To schedule", toSchedule],
                                        ["Already scheduled", repeatBookings],
                                      ].map(
                                        ([label, options]) =>
                                          options.length > 0 && (
                                            <optgroup key={label} label={label}>
                                              {options.map((p) => (
                                                <option key={p.id} value={p.id} data-repeat={options === repeatBookings || undefined}>
                                                  #{p.id} · {p.name}
                                                </option>
                                              ))}
                                            </optgroup>
                                          ),
                                      )}
                                    </select>
                                  </label>
                                )}
                              </div>
                            )}
                            {project && (
                              <>
                                <div className="booking-item">
                                  <BookingCard
                                    project={project}
                                    selection={{
                                      projectId: project.id,
                                      entryId: entry.id,
                                    }}
                                    selected={
                                      mobile
                                        ? undefined
                                        : selection?.entryId === entry.id
                                    }
                                    onSelect={mobile ? undefined : select}
                                    onBookingDragStart={onBookingDragStart}
                                    onReorder={entries.length > 1 ? moveRow : undefined}
                                    openEditor={openEditor}
                                  />
                                  <button
                                    type="button"
                                    className="unschedule-booking"
                                    aria-haspopup="dialog"
                                    aria-label={`Unschedule project ${project.id} from ${context}`}
                                    onClick={() => onUnschedule(entry.id)}
                                  >
                                    Unschedule
                                  </button>
                                </div>
                                {mobile && (
                                  <MoveBooking
                                    entry={entry}
                                    weeks={weeks}
                                    schedule={schedule}
                                    place={place}
                                    rowIndex={index}
                                    rowCount={entries.length}
                                    onReorder={moveRow}
                                  />
                                )}
                              </>
                            )}
                          </td>
                          <BookingCells
                            choices={choices}
                            fields={fields}
                            project={project}
                            notes={
                              entry
                                ? entry.notes
                                : schedule.openNotes?.[beam]?.[week.index]
                            }
                            context={
                              (entry
                                ? "project " + entry.projectId
                                : "open slot") +
                              " in " +
                              context
                            }
                            update={(field, value) =>
                              entry
                                ? edit(entry, field, value)
                                : editOpen(beam, week.index, field, value)
                            }
                          />
                        </>
                      ) : (
                        <td
                          colSpan={fields.length + 1}
                          className="reserved-note"
                        >
                          {reservedNote(cycle, beam, week)}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            );
          })}
        </table>
      </div>
    </section>
  );
}

function ScheduleHeader({ children }) {
  return (
    <div className="schedule-header">
      <PageHeading backHref="#/planner" backLabel="Back to cycle planner">Schedule Planner</PageHeading>
      {children}
    </div>
  );
}

function resourceChoices({ items, updateItems, canManage }, config) {
  function add(name) {
    const matches = items.filter(item => item.name.toLowerCase() === name.toLowerCase());
    const active = matches.find(item => !item.retired);
    if (active) return active;
    const retired = matches[0];
    const resource = { id: retired?.id ?? crypto.randomUUID(), name };
    updateItems(retired
      ? items.map(item => item.id === retired.id ? resource : item)
      : [...items, resource]);
    return resource;
  }
  return { items, config, onAdd: canManage ? add : undefined };
}

function Schedule({
  scheduleLocation,
  support,
  detectors,
  updatePlanning,
  projects,
  cycles,
  setCycles,
  mobile,
  openEditor,
}) {
  const supportChoices = resourceChoices(support, supportList);
  const choices = {
    "Primary CHESS Support": supportChoices,
    "Secondary CHESS Support": supportChoices,
    Detector: resourceChoices(detectors, detectorList),
  };
  const { params, navigate, restore } = scheduleLocation;
  const requestedBeam = params.get("beam");
  const beam = Object.hasOwn(beams, requestedBeam) ? requestedBeam : "ID1A3";
  const selectedCycle = params.get("cycle");
  const cycle = cycles.find((c) => c.name === selectedCycle) ?? cycles[0];
  const cycleName = cycle?.name ?? "";
  const tab = params.get("schedule");
  const [picked, select] = useState(null);
  const [bookingAction, setBookingAction] = useState(null);
  const selection =
    picked &&
    projects.some(
      (p) => p.id === picked.projectId && (p.active || picked.entryId),
    )
      ? picked
      : null;
  const [sort, setSort] = useState("flag");
  const [deleting, setDeleting] = useState(null);
  const [message, setMessage] = useState("");
  const messageTimer = useRef(null);
  const pinnedControls = useRef(null);
  const [mobileBookingsOpen, setMobileBookingsOpen] = useState(false);
  const mobileBookings = useRef(null);
  useEffect(() => () => window.clearTimeout(messageTimer.current), []);
  function announce(text) {
    window.clearTimeout(messageTimer.current);
    setMessage(text);
    if (text)
      messageTimer.current = window.setTimeout(() => setMessage(""), 5000);
  }
  if (!cycle)
    return (
      <>
        <ScheduleHeader />
        <p>No cycles to plan.</p>
        <a className="button secondary" href="#/cycles">Manage cycles</a>
      </>
    );
  const schedule =
    cycle.schedules.find((s) => s.id === tab) ||
    cycle.schedules.find((s) => s.id === cycle.current);
  // Alternative schedules can contain copies with the same booking IDs.
  const actionEntry = bookingAction?.cycle === cycleName && bookingAction.schedule === schedule.id
    ? schedule.entries.find(entry => entry.id === bookingAction.entryId)
    : null;
  const draggingBooking = actionEntry && bookingAction.kind === "drag";
  const pendingBooking = draggingBooking ? null : actionEntry;
  const validScope = (!selectedCycle || selectedCycle === cycleName) &&
    (!tab || tab === schedule.id) && (!requestedBeam || requestedBeam === beam);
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

  function writeBookingDrag(event, item) {
    event.dataTransfer.setData(dragType, JSON.stringify({ ...item, cycle: cycleName, schedule: schedule.id }));
    event.dataTransfer.effectAllowed = item.entryId ? "move" : "copy";
  }

  function paletteCard(project) {
    return (
      <BookingCard
        key={project.id}
        project={project}
        selection={{ projectId: project.id }}
        onBookingDragStart={writeBookingDrag}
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

  const scheduledCards = scheduled.map((project) => (
    <div key={project.id} className="scheduled-project">
      {locations.get(project.id).map((entry) => (
        <BookingCard
          key={entry.id}
          project={project}
          selection={{ projectId: project.id, entryId: entry.id }}
          onBookingDragStart={writeBookingDrag}
          flagged={isFlagged(project, cycleName) && cycleName}
          location={entry.beam + " · Week " + weeks[entry.week].label}
          onJump={(trigger) => jumpToBooking(entry, trigger)}
        />
      ))}
    </div>
  ));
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
            [week]: updateNote(weeks[week], field, value),
          },
        },
      };
    });
  }
  function setBeam(next) {
    navigate({ cycle: cycleName, schedule: schedule.id, beam: next });
  }
  function changeTab(id) {
    navigate({ cycle: cycleName, schedule: id || cycle.current, beam });
    setBookingAction(null);
    select(null);
    announce("");
  }
  function chooseCycle(name) {
    navigate({ cycle: name, beam });
    setBookingAction(null);
    select(null);
    announce("");
  }
  function copySchedule() {
    const id = crypto.randomUUID();
    changeCycle((c) => ({
      ...c,
      schedules: [
        ...c.schedules,
        {
          ...structuredClone(schedule),
          id,
          name: nextAlternativeName(c.schedules),
        },
      ],
    }));
    changeTab(id);
  }
  function place(item, beam, week, beforeId) {
    const source =
      item?.entryId && schedule.entries.find((e) => e.id === item.entryId);
    if (
      !item ||
      (item.entryId ? !source || source.projectId !== item.projectId : !active.some((p) => p.id === item.projectId))
    )
      return;
    if (!source && !item.repeatBooking && locations.has(item.projectId)) {
      announce("This project is already scheduled. Drag its booking to move it.");
      return;
    }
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
    const sameWeek = source && source.beam === beam && source.week === week;
    if (sameWeek) {
      const rows = schedule.entries.filter(e => e.beam === beam && e.week === week);
      const next = rows[rows.indexOf(source) + 1];
      if (beforeId === source.id || beforeId === next?.id) return;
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
      const entries = s.entries.filter(e => e.id !== entry.id);
      const index = beforeId ? entries.findIndex(e => e.id === beforeId) : -1;
      const insertAt = index < 0 ? entries.length : index;
      if (sameWeek) {
        entries.splice(insertAt, 0, source);
        return { ...s, entries };
      }
      const weeks = { ...s.openNotes?.[beam] };
      const notes = { ...entry.notes, ...weeks[week] };
      delete weeks[week];
      entries.splice(insertAt, 0, { ...entry, notes, beam, week });
      return {
        ...s,
        openNotes: { ...s.openNotes, [beam]: weeks },
        entries,
      };
    });
    setBookingAction(null);
    select(null);
    announce(sameWeek
      ? "Updated project order for " + beam + " week " + weeks[week].label + "."
      : "Placed MSN-C #" + project.id + " on " + beam + ".");
    return entry.id;
  }
  function edit(entry, field, value) {
    if (field === "Sample Status") {
      updatePlanning(entry.projectId, { sample: value });
      return;
    }
    const id = entry.id;
    changeEntries((entries) =>
      entries.map((e) =>
        e.id === id ? { ...e, notes: updateNote(e.notes, field, value) } : e,
      ),
    );
  }
  function startBookingAction(kind, entryId) {
    setBookingAction({ kind, entryId, cycle: cycleName, schedule: schedule.id });
  }
  function unschedule(entry) {
    const week = document.getElementById("booking-" + entry.id)?.closest(".agenda-week");
    flushSync(() => {
      changeEntries(entries => entries.filter(e => e.id !== entry.id));
      select(null);
    });
    announce(`Unscheduled MSN-C #${entry.projectId} from ${entry.beam}, week ${weeks[entry.week].label}.`);
    (week?.querySelector(".agenda-placement :is(select, button):enabled") ?? week?.querySelector("th"))
      ?.focus({ preventScroll: true });
  }
  const cyclePicker = (
    <label className="cycle-controls">
      Cycle
      <SelectWidth labels={cycles.map(c => c.name)}>
        <select value={cycleName} onChange={e => chooseCycle(e.target.value)}>
          {cycles.map(c => <option key={c.name}>{c.name}</option>)}
        </select>
      </SelectWidth>
    </label>
  );
  return (
    <>
      <ScheduleHeader>{!mobile && cyclePicker}</ScheduleHeader>
      {(!validScope || (!cycle.start && params.has("from"))) && (
        <p role="status">The linked schedule location is unavailable.</p>
      )}
      {!cycle.start && (
        <div className="cycle-setup-prompt">
          <p>This cycle needs a calendar before projects can be scheduled.</p>
          <a className="button secondary" href="#/cycles">Manage cycles</a>
        </div>
      )}
      <div className="schedule-pinned-controls" ref={pinnedControls}>
        <div className="schedule-toolbar">
          {mobile && cyclePicker}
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
            onMakeCurrent={() => {
              changeCycle((c) => ({ ...c, current: schedule.id }));
              announce("Current schedule updated.");
            }}
            onDelete={() => setDeleting({ cycle: cycleName, schedule: schedule.id })}
          />
        </div>
        {mobile && cycle.start && (
          <aside className="mobile-workload" aria-label="Active projects">
            <p>
              <strong>{toSchedule.length} to schedule</strong> ·{" "}
              {scheduled.length} scheduled
            </p>
            {scheduled.length > 0 && (
              <button type="button" className="text-action mobile-scheduled-toggle"
                aria-expanded={mobileBookingsOpen} aria-controls="mobile-scheduled-bookings"
                onClick={() => {
                  flushSync(() => setMobileBookingsOpen(!mobileBookingsOpen));
                  const list = mobileBookings.current;
                  if (!mobileBookingsOpen && list.getBoundingClientRect().top < pinnedControls.current.getBoundingClientRect().bottom) {
                    list.scrollIntoView({ block: "start" });
                  }
                }}>
                <Icon name="arrow" size={14} /> Scheduled ({scheduled.length})
              </button>
            )}
          </aside>
        )}
      </div>
      {mobile && cycle.start && scheduled.length > 0 && (
        <div id="mobile-scheduled-bookings" className="scheduled-projects mobile-scheduled-bookings"
          ref={mobileBookings} hidden={!mobileBookingsOpen}>
          {scheduledCards}
        </div>
      )}
      {deleting?.cycle === cycleName && deleting.schedule === schedule.id && schedule.id !== cycle.current && (
        <ConfirmationDialog destructive title={`Delete ${schedule.name}?`} action="Delete schedule" onClose={() => setDeleting(null)} onConfirm={() => {
          changeCycle(c => ({ ...c, schedules: c.schedules.filter(s => s.id !== schedule.id) }));
          changeTab("");
        }}>
          This removes the alternative schedule and its bookings from cycle {cycleName}.
        </ConfirmationDialog>
      )}
      {pendingBooking && (
        <ConfirmationDialog title="Unschedule this booking?" action="Unschedule" openedByDrop={bookingAction.kind === "drop"} onClose={() => setBookingAction(null)}
          onConfirm={() => unschedule(pendingBooking)}>
          Unschedule <strong>MSN-C #{pendingBooking.projectId} · {projects.find(p => p.id === pendingBooking.projectId)?.name}</strong>
          {" from "}{pendingBooking.beam}, week {weeks[pendingBooking.week].label} ({weeks[pendingBooking.week].date})?
          {" "}The project stays in the dashboard and keeps its other bookings.
        </ConfirmationDialog>
      )}
      <p role="status" className="plan-status">
        {message}
      </p>
      {cycle.start && (
        <div className="schedule-layout" onDragEnd={() => {
          setBookingAction(action => action?.kind === "drag" ? null : action);
        }}>
          {!mobile && (
            <aside
              className="plan-panel project-palette"
              onDragOver={event => {
                if (draggingBooking && event.dataTransfer.types.includes(dragType)) {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                }
              }}
              onDrop={event => {
                if (!draggingBooking || !event.dataTransfer.types.includes(dragType)) return;
                event.preventDefault();
                startBookingAction("drop", actionEntry.id);
              }}
            >
              {draggingBooking && <span className="unschedule-drop-hint">Drop here to unschedule</span>}
              <div className="palette-heading">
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
              </div>
              <div
                className="palette-project-list"
                role="region"
                aria-label="Active project list"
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
                {scheduled.length > 0 && (
                  <details className="scheduled-projects">
                    <summary>Scheduled ({scheduled.length})</summary>
                    {scheduledCards}
                  </details>
                )}
              </div>
            </aside>
          )}
          <BeamScheduleTable
            key={cycleName + "/" + schedule.id}
            pinnedControls={pinnedControls}
            mobile={mobile}
            toSchedule={toSchedule}
            scheduled={scheduled}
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
            from={validScope ? params.get("from") : null}
            to={validScope ? params.get("to") : null}
            restore={restore}
            onLink={(from, to) => navigate({
              cycle: cycleName,
              schedule: schedule.id,
              beam,
              ...(from && { from }),
              ...(to && to !== from && { to }),
            })}
            edit={edit}
            onUnschedule={id => startBookingAction("confirm", id)}
            onBookingDragStart={(event, item) => {
              writeBookingDrag(event, item);
              startBookingAction("drag", item.entryId);
            }}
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
  scheduleLocation,
  projects,
  cycles,
  setCycles,
  updatePlanning,
}) {
  function createCycle(name, calendar) {
    setCycles((items) => [...items, newCycle(name, calendar)]);
  }
  const [editingId, setEditingId] = useState(null);
  const trigger = useRef(null);
  const project = projects.find((p) => p.id === editingId);
  function openEditor(id, element) {
    trigger.current = element;
    setEditingId(id);
  }
  function closeEditor(restoreFocus = true) {
    setEditingId(null);
    if (!restoreFocus) return;
    requestAnimationFrame(() =>
      (trigger.current?.isConnected
        ? trigger.current
        : document.getElementById("main-content")
      )?.focus({ preventScroll: true }),
    );
  }
  const mobile = useSyncExternalStore(watchWidth, () => compact.matches);
  return (
    <div className={scheduleView ? "cycle-planner" : "cycle-planner centered-page"}>
      {scheduleView ? (
        <Schedule
          scheduleLocation={scheduleLocation}
          support={support}
          detectors={detectors}
          updatePlanning={updatePlanning}
          {...{
            projects,
            cycles,
            setCycles,
            mobile,
            openEditor,
          }}
        />
      ) : (
        <>
          <PageHeading>Beamtime Cycle Planner</PageHeading>
          <PriorityBoard
            createCycle={createCycle}
            projects={projects.filter((p) => p.active)}
            {...{ cycles, updatePlanning, openEditor }}
          />
        </>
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
