import React from "react";
import { beams } from "./plannerData.js";

export default function MoveBooking({ entry, weeks, schedule, place, rowIndex, rowCount, onReorder }) {
  return (
    <select
      className="move-booking"
      aria-label={"Move project " + entry.projectId}
      value=""
      onChange={(e) => {
        const item = { projectId: entry.projectId, entryId: entry.id };
        if (e.target.value === "up" || e.target.value === "down") {
          onReorder(e.target.value === "up" ? -1 : 1);
          return;
        }
        const [target, index] = e.target.value.split("/");
        place(
          item,
          target,
          Number(index),
        );
      }}
    >
      <option disabled value="">
        Move to…
      </option>
      {rowCount > 1 && (
        <optgroup label="Within this week">
          <option value="up" disabled={rowIndex === 0}>Move up</option>
          <option value="down" disabled={rowIndex === rowCount - 1}>Move down</option>
        </optgroup>
      )}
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
  );
}
