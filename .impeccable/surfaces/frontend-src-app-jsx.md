---
version: 1
slug: "frontend-src-app-jsx"
primary_target: "frontend/src/App.jsx"
related_targets: ["frontend/src/pages","frontend/src/components","frontend/src/styles"]
---

# Surface brief: yourz-itinerary frontend revamp (round 2)

Mode: Operate (app UI); auth pages share the same world. Replaces the "Tiket Perjalanan" world: owner found it too close to the first look, rigid, with no traveller soul.

## Audience, job, constraints
Broad audience, desktop to plan and phone to travel. Job: know what is next, build and change a shared plan. Bilingual ID/EN. Keep Google Maps, Unsplash, weather. WCAG AA, 44px targets, visible focus, reduced motion. Every destructive or session-ending action (logout, delete, revoke, leave) asks for confirmation in a modal dialog.

## Direction contract

THESIS: A trip is a field journal you carry. Each day is a page in a bound notebook: items are written lines, places and photos are taped in, "now" is marked with a highlighter. Refuses the ticket/perforation look of round 1, the Airbnb listing grid, and the generic card accordion.

OWN-WORLD: Committed bookcloth: a saturated deep teal notebook cover (#0f5c57 family) owns the shell rail and header (30-60% of chrome). Pages are cool white with a faint dot grid, never cream. Ballpoint-blue ink for text, washi-tape colours (coral, mustard, sky, leaf) as day identities on index tabs, yellow highlighter strip marks "now", red-orange rubber-stamp ink only for state stamps (Selesai, Dibatalkan), true red only for destructive. Handwritten display face for trip titles, day headings and margin notes only; plain humanist sans for UI and data, tabular mono for times and costs. Photos are taped corners with slight, fixed rotation (max 1.5deg, none when reduced motion or dense lists). Standard controls remain standard; the world dresses them, never replaces them.

STORY: The traveller opens a trip and lands on today's page, ribbon bookmark on it: next line highlighted with time, place, weather and a map link. The planner flips pages by index tabs, adds a line in place, tapes in a place photo. A viewer sees read-only pages with no edit controls. Success: nobody asks "what's next?" in the group chat.

FIRST VIEWPORT: Trip detail. Mobile 390x844: teal cover header (back, handwritten trip title, dates, member avatars), index tabs for Day 1..N in washi colours, today's page open: highlighted "next" line, then written lines with mono times, taped place photo beside the first item, bookmark ribbon at the page corner; bottom nav of three items, 44px targets. Desktop >=992: teal left rail, centre notebook page, right map column; "Tambah kegiatan" sits at the end of the open page, visible.

FORM: Chosen from the decision hand as IMPECCABLE'S PICK, position 1 of 7; roll assigned a different world and the user chose the pick. seed: seed:b4863370c71a9877

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Phases
1. Tokens, fonts, shell, shared ConfirmDialog restyle + logout/delete confirmation everywhere.
2. Auth pages, trip list.
3. Trip detail + timeline (day tabs, ribbon, highlighter, taped photos), map column.
4. Forms and account.
