import React from "react";

export const sampleStatuses = [
  "Awaiting Shipment to CHESS",
  "At CHESS",
  "In Analysis",
  "Returned to Client",
  "Donated to Thrift Store",
];

export function sampleStatusLabel(value) {
  if (typeof value !== "string") return "";
  if (value === "Not received") return sampleStatuses[0];
  return (
    sampleStatuses.find(
      (status) => status.toLowerCase() === value.trim().toLowerCase(),
    ) ?? value
  );
}

export default function SampleStatusSelect({ value, onChange, ...props }) {
  const selected = sampleStatusLabel(value);
  return (
    <select
      {...props}
      value={selected}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="" aria-label="No selection" />
      {selected && !sampleStatuses.includes(selected) && (
        <option>{selected}</option>
      )}
      {sampleStatuses.map((status) => (
        <option key={status}>{status}</option>
      ))}
    </select>
  );
}
