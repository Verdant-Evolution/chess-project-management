// Week endpoints span every booking in that calendar week. Booking IDs survive
// reordering and project renumbering, so a shared link still identifies the booking.
export function scheduleLines(weeks, schedule, beam) {
  const byWeek = new Map();
  for (const entry of schedule.entries) {
    if (entry.beam !== beam) continue;
    if (!byWeek.has(entry.week)) byWeek.set(entry.week, []);
    byWeek.get(entry.week).push(entry);
  }
  const bounds = new Map();
  let next = 0;
  const groups = weeks.map(week => {
    const entries = week.bookable ? byWeek.get(week.index) ?? [] : [];
    const first = next;
    const last = first + Math.max(entries.length, 1) - 1;
    bounds.set("week:" + week.index, { first, last });
    entries.forEach((entry, index) => {
      bounds.set("booking:" + entry.id, { first: first + index, last: first + index });
    });
    next = last + 1;
    return { week, entries, first, last };
  });
  return { groups, bounds };
}

export function linkedRange(bounds, from, to = from) {
  const a = bounds.get(from);
  const b = bounds.get(to);
  if (!a || !b) return null;
  return { first: Math.min(a.first, b.first), last: Math.max(a.last, b.last) };
}
