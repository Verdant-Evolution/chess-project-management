import React, { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Icon from "./Icon.jsx";
import SelectWidth from "./SelectWidth.jsx";
import { shortScheduleName } from "./plannerData.js";

function tabLabel(schedule, current) {
  const isCurrent = schedule.id === current;
  if (isCurrent && ["Original schedule", "Current schedule"].includes(schedule.name)) return "Current";
  const name = shortScheduleName(schedule.name);
  return isCurrent ? name + " · Current" : name;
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
  const tabStrip = useRef(null);
  const activeTab = useRef(null);
  const picker = useRef(null);
  const alternative = schedule.id !== cycle.current;
  const ordered = [...cycle.schedules].sort(
    (a, b) => Number(b.id === cycle.current) - Number(a.id === cycle.current),
  );

  useLayoutEffect(() => {
    const strip = tabStrip.current;
    const tab = activeTab.current;
    if (!strip || !tab) return;

    function revealTab() {
      const viewport = strip.getBoundingClientRect();
      const selected = tab.getBoundingClientRect();
      if (selected.left < viewport.left) strip.scrollLeft += selected.left - viewport.left;
      else if (selected.right > viewport.right) strip.scrollLeft += selected.right - viewport.right;
    }

    revealTab();
    const observer = new ResizeObserver(revealTab);
    observer.observe(strip);
    observer.observe(tab);
    return () => observer.disconnect();
  }, [mobile, schedule.id, schedule.name, cycle.current]);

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

  const actions = (
    <>
      <button
        type="button"
        className="schedule-actions-trigger button secondary"
        popoverTarget="schedule-action-list"
        aria-label="Schedule actions"
        title="Schedule actions"
      >
        {mobile ? (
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
        ) : (<>Actions <Icon name="arrow" size={14} /></>)}
      </button>
      <div
        id="schedule-action-list"
        className="dropdown-menu schedule-action-list"
        popover="auto"
        onClickCapture={(event) => {
          // Promotion and deletion can unmount the chosen button.
          if (event.target.closest("button"))
            event.currentTarget.hidePopover();
        }}
        role="group"
        aria-label="Schedule actions"
      >
        {mobile && <button onClick={onCopy}>Add alternative schedule</button>}
        <button onClick={() => begin(schedule)}>Rename schedule</button>
        {alternative && (
          <>
            <button onClick={onMakeCurrent}>Make current</button>
            <button className="danger" aria-haspopup="dialog" onClick={onDelete}>
              Delete alternative
            </button>
          </>
        )}
      </div>
    </>
  );

  if (mobile) {
    return (
      <nav className="mobile-schedules" aria-label="Schedules">
        <label>
          Schedule
          {editing === schedule.id ? (
            editor(schedule)
          ) : (
            <SelectWidth labels={ordered.map(item => tabLabel(item, cycle.current))}>
              <select ref={picker} value={schedule.id} onChange={e => onSelect(e.target.value)}>
                {ordered.map(item => (
                  <option key={item.id} value={item.id}>{tabLabel(item, cycle.current)}</option>
                ))}
              </select>
            </SelectWidth>
          )}
        </label>
        {actions}
      </nav>
    );
  }

  return (
    <nav className="scenario-tabs" aria-label="Schedules">
      <div className="schedule-tab-strip" ref={tabStrip}>
        {ordered.map((item) => (
          <span className="schedule-tab" key={item.id}>
            <button
              ref={item.id === schedule.id ? activeTab : undefined}
              aria-current={item.id === schedule.id ? "page" : undefined}
              style={editing === item.id ? { visibility: "hidden" } : undefined}
              title={tabLabel(item, cycle.current) + " · Double-click or press F2 to rename"}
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
      </div>
      <button className="button secondary add-scenario" onClick={onCopy}
        aria-label="Add alternative schedule" title="Add alternative schedule">
        <Icon name="plus" size={16} />
      </button>
      {actions}
    </nav>
  );
}
