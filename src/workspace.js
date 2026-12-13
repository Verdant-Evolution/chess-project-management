// Keys match the identifiers already used by project links and schedule entries.
export const groups = ["projects", "cycles", "support", "detectors"];
export const recordKey = (group, item) =>
  group === "cycles" ? item.name : item.id;

export function changesBetween(before, after) {
  const changes = {};
  for (const group of groups) {
    if (before[group] === after[group]) continue;
    const old = new Map(
      before[group].map((item) => [recordKey(group, item), item]),
    );
    const order = after[group].map((item) => recordKey(group, item));
    const upsert = after[group].filter(
      (item) => old.get(recordKey(group, item)) !== item,
    );
    const keys = new Set(order);
    const remove = [...old.keys()].filter((key) => !keys.has(key));
    if (
      upsert.length ||
      remove.length ||
      order.some((key, i) => recordKey(group, before[group][i]) !== key)
    ) {
      changes[group] = { upsert, remove, order };
    }
  }
  return changes;
}
