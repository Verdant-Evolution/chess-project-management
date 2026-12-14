import Icon from "./Icon.jsx";

export default function PageHeading({ children, backHref = "#/", backLabel = "Back to projects", className = "" }) {
  return (
    <div className={`page-title-row ${className}`.trim()}>
      <a className="back-link" href={backHref} aria-label={backLabel} title={backLabel}>
        <Icon name="back" size={20} />
      </a>
      <h1>{children}</h1>
    </div>
  );
}
