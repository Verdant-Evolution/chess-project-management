import { useId, useLayoutEffect, useRef } from "react";

// Backdrop events target the dialog itself.
function isBackdrop(event) {
  const dialog = event.currentTarget;
  if (dialog.closedBy === "any" || event.target !== dialog) return false;
  const { top, right, bottom, left } = dialog.getBoundingClientRect();
  return event.clientX < left || event.clientX >= right ||
    event.clientY < top || event.clientY >= bottom;
}

export default function Dialog({ openedByDrop = false, ...props }) {
  const backdropPress = useRef(false);
  return (
    <dialog
      {...props}
      // A drag can finish over the backdrop after its drop has opened the dialog.
      // In that case dismiss only on a fresh backdrop press and click.
      closedby={openedByDrop ? "closerequest" : "any"}
      onPointerDown={event => { backdropPress.current = isBackdrop(event); }}
      onPointerCancel={() => { backdropPress.current = false; }}
      onClick={event => {
        if (backdropPress.current && isBackdrop(event)) event.currentTarget.close();
        backdropPress.current = false;
      }}
    />
  );
}

export function ConfirmationDialog({ title, children, action, destructive = false, openedByDrop, onConfirm, onClose }) {
  const ref = useRef(null);
  const id = useId();
  useLayoutEffect(() => { ref.current.showModal(); }, []);
  return (
    <Dialog ref={ref} openedByDrop={openedByDrop} className="project-dialog" aria-labelledby={id} aria-describedby={id + "-message"} onClose={onClose}>
      <div className="dialog-content">
        <h2 id={id}>{title}</h2>
        <p id={id + "-message"}>{children}</p>
        <div className="dialog-actions">
          <button type="button" className="button secondary" autoFocus onClick={() => ref.current.close()}>Cancel</button>
          <button type="button" className={destructive ? "button danger" : "button primary"} onClick={() => {
            ref.current.close();
            onConfirm();
            onClose();
          }}>{action}</button>
        </div>
      </div>
    </Dialog>
  );
}
