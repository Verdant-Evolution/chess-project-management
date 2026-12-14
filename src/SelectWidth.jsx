import React from "react";

// Stack labels in one grid cell so the widest option determines intrinsic width.
// A native selector can occupy the cell, or a custom trigger can show its active label.
export default function SelectWidth({ labels, value, renderLabel = label => label, children }) {
  return (
    <span className="select-width">
      {labels.map((label, index) => (
        <span key={index} aria-hidden="true" className="select-width-label"
          data-visible={label === value || undefined}>
          {renderLabel(label)}
        </span>
      ))}
      {children}
    </span>
  );
}
