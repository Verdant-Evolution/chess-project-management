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
  children,
}) {
  const [editing, setEditing] = useState(null);
  const activeTab = useRef(null);
  const mobileRename = useRef(null);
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
        (mobile ? mobileRename : activeTab).current?.focus();
      } else {
        setEditing(null);
      }
    }
    return (
      <input
        className="schedule-name-input"
        aria-label="Schedule name"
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

  return (
    <nav className="scenario-tabs" aria-label="Schedules">
      {mobile ? (
        <>
          <label>
            Schedule
            {editing === schedule.id ? (
              editor(schedule)
            ) : (
              <select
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
          {editing !== schedule.id && (
            <button ref={mobileRename} onClick={() => begin(schedule)}>
              Rename
            </button>
          )}
        </>
      ) : (
        ordered.map((item) => (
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
        ))
      )}
      <button className="add-scenario" onClick={onCopy}>
        + Add alternative schedule
      </button>
      {children}
    </nav>
  );
}
