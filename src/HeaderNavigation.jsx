import React, { useEffect, useRef, useSyncExternalStore } from "react";

const destinations = [
  ["#/", "Projects"],
  ["#/planner", "Beamtimes"],
  ["#/planner/schedule", "Schedules"],
  ["#/cycles", "Cycles"],
  ["#/settings", "Settings"],
];
const compactHeader = window.matchMedia("(max-width: 850px)");
function subscribe(listener) {
  compactHeader.addEventListener("change", listener);
  return () => compactHeader.removeEventListener("change", listener);
}

export default function HeaderNavigation({ route }) {
  const compact = useSyncExternalStore(subscribe, () => compactHeader.matches);
  const menu = useRef(null);
  useEffect(() => {
    if (menu.current?.matches(":popover-open")) menu.current.hidePopover();
  }, [route]);

  return (
    <>
      {compact && (
        <button
          className="nav-trigger icon-button"
          type="button"
          popoverTarget="site-navigation"
          aria-label="Navigation menu"
          title="Navigation menu"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      )}
      <nav
        ref={menu}
        id="site-navigation"
        className={compact ? "site-navigation dropdown-menu" : "site-navigation"}
        aria-label="Main navigation"
        popover={compact ? "auto" : undefined}
      >
        {destinations.map(([href, label]) => (
          <a
            key={href}
            href={href}
            aria-current={
              (route === "#" || !route ? "#/" : route) === href
                ? "page"
                : href === "#/" && route.startsWith("#/projects/")
                  ? "location"
                  : undefined
            }
            onClick={() => {
              if (compact) menu.current.hidePopover();
            }}
          >
            {label}
          </a>
        ))}
      </nav>
    </>
  );
}
