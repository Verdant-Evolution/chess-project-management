import { useEffect, useState } from "react";

const storageKey = "cornell-chess-cycle-planner-v1";
export const priorities = ["Unassigned", "High", "Medium", "Low"];
export const beams = {
  ID1A3: [
    "Sample Status",
    "PI/Point Person",
    "Mono/White",
    "Staging",
    "Detector",
    "Primary CHESS Support",
    "Secondary CHESS Support",
    "BTR Name",
    "Program Sponsor",
  ],
  ID3A: [
    "Sample Status",
    "PI/Point Person",
    "DCM/ML",
    "Staging",
    "Detector",
    "Program Sponsor",
  ],
};

export function updateNote(notes, field, value) {
  const next = { ...notes, [field]: value };
  if (field === "Program Sponsor") delete next["FAST/SMB Swap"];
  return next;
}

export function reservedNote(cycle, beam, week) {
  return cycle.exampleAlignment && beam === "ID1A3" && week.index === 0
    ? "Sept 19th New Trajectory II Alignment – Test Mono Flyscanning and Bending · Mono"
    : "";
}

export function newCycle(name, calendar = {}) {
  return {
    name,
    start: "",
    exampleAlignment: false,
    ...calendar,
    current: "current",
    nextNumber: 1,
    schedules: [{ id: "current", name: "Original schedule", entries: [] }],
  };
}

function weekDate(start, offset) {
  const date = new Date(start + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + offset * 7);
  return date;
}

// Keep the calendar positions used by bookings saved before cycles were configurable.
function originalCalendar(start) {
  return {
    start,
    firstWeek: weekDate(start, 1).toISOString().slice(0, 10),
    weekCount: 9,
    machineWeeks: [5],
  };
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "2-digit",
  day: "2-digit",
  year: "numeric",
});

export function cycleWeeks({ start, firstWeek, weekCount, machineWeeks }) {
  if (!start || !firstWeek) return [];
  const studies = new Set(machineWeeks);
  let run = 0;
  return Array.from({ length: weekCount + 1 }, (_, index) => {
    const bookable = index > 0 && !studies.has(index);
    const label = bookable
      ? String(++run)
      : index === 0
        ? "Alignment"
        : "Machine Studies (No X-rays)";
    return {
      index,
      label,
      bookable,
      date: dateFormat.format(
        index === 0 ? weekDate(start, 0) : weekDate(firstWeek, index - 1),
      ),
    };
  });
}

export function useCycles() {
  const [cycles, setCycles] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (
        Array.isArray(saved) &&
        saved.every((c) => c?.schedules?.some((s) => s.id === c.current))
      )
        return saved.map((c) => ({
          exampleAlignment: c.name === "2026-3",
          ...c,
          ...(c.start && c.weekCount == null ? originalCalendar(c.start) : {}),
        }));
    } catch {
      /* Start with the example cycle if storage is unavailable. */
    }
    return [
      newCycle("2026-3", {
        ...originalCalendar("2026-09-16"),
        exampleAlignment: true,
      }),
      newCycle("2027-1"),
    ];
  });
  const [error, setError] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(cycles));
      setError(false);
    } catch {
      setError(true);
    }
  }, [cycles]);
  return [cycles, setCycles, error];
}
