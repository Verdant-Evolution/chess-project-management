# Dashboard UI inventory

Each row lists a user-facing surface and its controls. The same surface can have a table on desktop and cards or a sheet on mobile.

| Surface | Controls and states |
| --- | --- |
| App header | Home link, skip link, Projects, Beamtimes, Schedules, Cycles, Settings, mobile navigation menu, avatar menu, light/dark radio choices, current-page indicator |
| Projects | Profile summary, project count, New Project, search, Hide inactive, sortable table headings, mobile sort picker, status badge, project links, Delete, clear filters, empty results |
| Project dashboard | Back to projects, inline MSN-C number, BTR and title editors, status and priority pickers, Description, Team, data-statement disclosure and protected-data checkbox |
| Milestones and beamtimes | Completion count, milestone toggles, feasibility and defense checks, per-beamtime progress, mobile beamtime disclosure, Edit, Delete, Add beamtime, final deliverable, program requirement checks, sample status |
| Team and contacts | Sidebar or mobile dialog, primary scientist, external contact, team count, add person, sort table or mobile list, edit name and company, save, cancel, remove member |
| Beamtime Cycle Planner | Back to projects, active project count, project count per priority group, project editor triggers, contact name, priority picker, available-cycle action menu, removable cycle tags, Schedule Planner link, create cycle |
| Schedule Planner | Back to cycle planner, cycle picker, scrollable schedule tabs and copy button on desktop, schedule picker on mobile, schedule actions for renaming, promotion and deletion, mobile copy action, Cycles link for an empty planner or missing calendar |
| Schedule table and project palette | Beamline selector, sort by flagged cycle or priority, scheduled disclosure, booking location links, draggable project cards, add/place project, mobile move and reorder picker, Unschedule action and sidebar drop target, week and booking permalinks, Shift-click range selection, click-away and keyboard dismissal, horizontally scrollable table with sticky headers |
| Booking fields | Point person, beam mode or DCM/ML, staging, detector, program sponsor, primary and secondary CHESS support, sample status, BTR name, add detector or support staff |
| Planner project editor | Close, project dashboard link, progress and phase indicators, project number, name, description, priority, status, Cancel and Save changes |
| Cycles | Back to projects, calendar summary or empty state, Add cycle, Edit and Delete. Add/edit form includes name, alignment, first week, duration, and down weeks |
| Laboratory settings | Back to projects, support and detector lists, empty and restricted states, name fields, Add, Rename, Cancel edit, Save and Remove |
| Dialogs | New project, project description, delete project, undo milestones, edit/delete beamtime, edit/remove team member, add/edit/delete cycle, delete schedule, unschedule booking, add staff/detector. Header close, footer cancel/confirm, Escape and backdrop dismissal |
| Workspace and recovery | Loading, legacy browser-data review, overlap checkbox, import/keep workspace, save or conflict notice, Retry, Download edits, Reload dashboard, undo/redo shortcuts (Ctrl+Z, Ctrl+Y, or Cmd+Z and Cmd+Shift+Z on Mac), project-not-found return link |

## Shared treatments

| Element | Implementation and use |
| --- | --- |
| Return navigation | `BackLink.jsx` renders the destination label and a 16 px chevron on all six return paths. The schedule links to its parent planner. Project details, the beamtime planner, cycles, settings, and project-not-found link to Projects. |
| Navigation and commands | Anchors navigate to routes. Standard primary, secondary, and destructive commands use `.button` in `styles.css`. The compact New Project toolbar button leaves room for the list controls. |
| Row actions | `.text-action` supplies the type, padding, radius and hover state for text actions in project, beamtime, cycle, resource and alternative-schedule rows. `.destructive` supplies the removal color. Bookings use a compact Unschedule link-style button. Narrow team rows use named icon buttons. |
| Icons and close controls | `Icon.jsx` supplies recurring directional, close and trash icons. `CloseButton.jsx` gives dialog and panel headers the same labeled close control. `Checkmark.jsx` supplies workflow checks. |
| Fields and validation | Standard dialog, detail, sidebar, team and settings fields share padding, 16 px text, border, radius and minimum height in `styles.css`. Inline editors follow their display text. Booking cells have a dense field height and wrap long notes. Field errors use `.field-error`. |
| Pickers and menus | `dropdowns.css` defines menu rows, separators, chevrons, selected state and keyboard focus. `PrioritySelect`, `ProjectStatusSelect` and `SampleStatusSelect` carry their meanings between screens. Action menus use the same rows. |
| Segmented choices and tabs | The beamline and palette sort controls share a segmented appearance, selected fill, and text contrast. Schedule tabs identify the active schedule and support renaming. Mobile exposes those schedules through the shared picker. |
| Status, priority and counts | Status uses `data-project-status`. Priority uses `data-priority` across pickers, project cards and bookings. Collection badges use `.count`. Completion summaries show a numerator and denominator, and workflow indicators show individual steps. |
| Dialogs and interaction states | `Dialog.jsx` centralizes modal dismissal. Footer actions use the standard button variants. Editable fields use the restrained field focus outline. Links and commands have visible keyboard focus. Theme colors, control metrics and reduced-motion rules live in `styles.css`. |
| Page and section headings | Each route has a page heading. The schedule uses a compact title beside its cycle controls to leave space for the table. Dialogs and panels use subordinate headings connected to their accessible names. |
| Tables, cards and panels | Project and team tables use `SortableHeader`, with a sort control on mobile. The schedule preserves its column layout with horizontal scrolling. Panels, list dividers, card borders, raised surfaces, and body text use theme colors from `styles.css`. |
| Disclosures, selection and feedback | Expandable sections use a summary or a named button with expanded state. Checkboxes represent independent checks, radio groups and pressed buttons show exclusive choices, and import/save errors and undo/redo notices use alert or status regions. |
