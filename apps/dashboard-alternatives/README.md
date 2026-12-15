# Interactive VibeHub dashboard

Three design alternatives share one complete browser-local demo:

1. Goal overview: project goal cards, then a ticket board.
2. Goal workspace: persistent goal navigation and grouped executable tasks.
3. Decision desk: goal progress and actionable human decisions.

Goal workspace (option 2) is the default. Its goal sidebar stays available on the overview and inside each goal; on small screens, the Goals button opens the same navigation in a dialog. Goal progress uses 20 copper segments with subtle hover feedback and completed-task counts instead of visible percentages. Reduced-motion preferences disable the hover animation.

## Interactions

- Create projects, goals, tasks and Context records.
- Edit outcomes, goal dependencies, parent membership and task prerequisites.
- View both goals and tickets as boards or graphs inside the same dashboard. Boards use six ordered status lanes: Needs you, Agent working, Agent ready, Needs planning, Waiting, and Completed. Goal lanes reflect the highest-priority unfinished work across the whole goal; its progress remains visible on the card. Empty lanes retain their headers and counts; narrow screens scroll horizontally.
- Zoom, fit and drag empty graph canvas to pan; select any node to drill down.
- Switch projects in the sidebar, then select a branch to see its goals and executable tasks. Branches come from the selected project’s demo records; switching here does not run Git checkout. Goal progress remains the overall outcome progress.
- Branch scope persists when opening goals, returning to the goal overview, and reloading. Project switches clear the previous branch scope.
- Filter by status and search.
- Inspect acceptance, activity, prerequisites and downstream tasks in a popup.
- Record a human decision, save it as Context, and release eligible dependent work.
- Start, pause and complete simulated agent tasks; progress updates automatically.
- Inspect goal activity and individual Context records.
- Undo the last change, or reset to sample data (also undoable during the session).
- Preserve demo data on reload through browser localStorage. Navigation state is in the URL and supports browser Back/Forward.

Dependencies prevent tasks from starting before prerequisites complete. Relationship edits reject cycles. A request for another approach returns a human task to planning and does not release its dependents. Progress counts direct tasks; sub-goals are separate outcomes.

## Run

```sh
node scripts/vh-dashboard-alternatives.mjs --open
```

Default goal and ticket views are Board. System light/dark preference is followed. Both graphs reuse the existing dashboard layout module; the canonical ticket graph code is unchanged.

This is a complete interactive demo, not an agent runtime or a writer for real VibeHub records. Changes stay in this browser under `vibehub-dashboard-demo-v2`; no real project files or GitHub data are modified. Browser storage is specific to the host and port, so reuse the same port to return to saved demo data. If browser storage is unavailable, a visible notice explains that changes last only for the session.
