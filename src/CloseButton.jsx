import Icon from "./Icon.jsx";

export default function CloseButton({ label, onClick, className = "" }) {
  return (
    <button type="button" className={`button secondary close-button ${className}`.trim()} aria-label={label} onClick={onClick}>
      <Icon name="close" size={18} /> Close
    </button>
  );
}
