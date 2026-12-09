import React, { useRef, useState } from "react";
import { flushSync } from "react-dom";

function tabLabel(schedule, current) {
  if (schedule.id !== current) return schedule.name;
  return schedule.name === "Original schedule" ||
    schedule.name === "Current schedule"
    ? "Current schedule"
    : schedule.name + " · Current";
}

export default function ScheduleTabs({
  cycle,
  schedule,
  mobile,
  onSelect,
  onRename,
  onCopy,
  onMakeCurrent,
  onDelete,
}) {
  const [editing, setEditing] = useState(null);
  const activeTab = useRef(null);
  const picker = useRef(null);
  const alternative = schedule.id !== cycle.current;
  const ordered = [...cycle.schedules].sort(
    (a, b) => Number(b.id === cycle.current) - Number(a.id === cycle.current),
  );

  function begin(item) {
    onSelect(item.id);
    setEditing(item.id);
  }

  function editor(item) {
    function finish(input, save, restoreFocus) {
      const name = input.value.trim();
      if (save && name && name !== item.name) onRename(item.id, name);
      if (restoreFocus) {
        flushSync(() => setEditing(null));
        (mobile ? picker : activeTab).current?.focus();
      } else {
        setEditing(null);
      }
    }
    return (
      <input
        className="schedule-name-input"
        aria-label="Schedule name"
        enterKeyHint="done"
        autoFocus
        defaultValue={item.name}
        onFocus={(e) => e.target.select()}
        onBlur={(e) => finish(e.currentTarget, true, false)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || !["Enter", "Escape"].includes(e.key))
            return;
          e.preventDefault();
          // Discard the draft before focus leaves on Escape.
          if (e.key === "Escape") e.currentTarget.value = item.name;
          finish(e.currentTarget, e.key === "Enter", true);
        }}
      />
    );
  }

  if (mobile) {
    return (
      <nav className="mobile-schedules" aria-label="Schedules">
        <label>
          Schedule
          {editing === schedule.id ? (
            editor(schedule)
          ) : (
            <select
              ref={picker}
              value={schedule.id}
              onChange={(e) => onSelect(e.target.value)}
            >
              {ordered.map((item) => (
                <option key={item.id} value={item.id}>
                  {tabLabel(item, cycle.current)}
                </option>
              ))}
            </select>
          )}
        </label>
        <button
          type="button"
          className="schedule-actions-trigger button secondary"
          popoverTarget="schedule-action-list"
          aria-label="Schedule actions"
          title="Schedule actions"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <circle cx="4" cy="10" r="1.6" />
            <circle cx="10" cy="10" r="1.6" />
            <circle cx="16" cy="10" r="1.6" />
          </svg>
        </button>
        <div
          id="schedule-action-list"
          className="planner-action-list schedule-action-list"
          popover="auto"
          onClickCapture={(event) => {
            // Promotion and deletion can unmount the chosen button.
            if (event.target.closest("button"))
              event.currentTarget.hidePopover();
          }}
          role="group"
          aria-label="Schedule actions"
        >
          <button onClick={onCopy}>Add alternative schedule</button>
          <button onClick={() => begin(schedule)}>Rename schedule</button>
          {alternative && (
            <>
              <button onClick={onMakeCurrent}>Make current</button>
              <button className="danger" onClick={onDelete}>
                Delete alternative
              </button>
            </>
          )}
        </div>
      </nav>
    );
  }

  return (
    <nav className="scenario-tabs" aria-label="Schedules">
      {ordered.map((item) => (
        <span className="schedule-tab" key={item.id}>
          <button
            ref={item.id === schedule.id ? activeTab : undefined}
            aria-current={item.id === schedule.id ? "page" : undefined}
            style={editing === item.id ? { visibility: "hidden" } : undefined}
            title="Double-click or press F2 to rename"
            onClick={() => onSelect(item.id)}
            onDoubleClick={() => begin(item)}
            onKeyDown={(e) => {
              if (e.key === "F2") {
                e.preventDefault();
                begin(item);
              }
            }}
          >
            {tabLabel(item, cycle.current)}
          </button>
          {editing === item.id && editor(item)}
        </span>
      ))}
      <button className="add-scenario" onClick={onCopy}>
        + Add alternative schedule
      </button>
      {alternative && (
        <div className="alternative-actions">
          <button className="button secondary" onClick={onMakeCurrent}>
            Make current
          </button>
          <button className="text-action" onClick={onDelete}>
            Delete alternative
          </button>
        </div>
      )}
    </nav>
  );
}
