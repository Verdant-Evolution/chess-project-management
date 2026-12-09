import React from "react";
import { beams } from "./plannerData.js";

export default function MoveBooking({ entry, weeks, schedule, place }) {
  return (
    <select
      className="move-booking"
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
  );
}
