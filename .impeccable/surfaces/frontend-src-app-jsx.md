---
version: 1
slug: "frontend-src-app-jsx"
primary_target: "frontend/src/App.jsx"
related_targets: ["frontend/src/pages","frontend/src/components","frontend/src/styles"]
---

# Surface brief: yourz-itinerary frontend redesign

Mode: Operate (app UI); auth pages share the same world. Redesign: replaces the Airbnb-style look and the green/amber login hero.

## Audience, job, constraints
Broad audience, desktop to plan and phone to travel. Job: know what is next, and build/change a shared plan. Bilingual ID/EN, user-selectable. Keep Google Maps, Unsplash, weather. WCAG AA, 44px targets, visible focus, reduced motion. Backend work is a separate phase.

## Direction contract

THESIS: A trip is a set of tickets. Each day is a ticket with a tear-off stub carrying real data (day, date, countdown); the app opens on what is next, not on a gallery. Refuses the Airbnb listing-card/destination-browsing arrangement and the generic card-accordion timeline.

OWN-WORLD: Committed ultramarine/ink-blue field owns the shell header and day rail (30-60% of chrome); cool thermal-white paper surfaces for tickets; stamp-amber marks "now" and used as a field, never as text on white; red reserved for destructive and error. Signage-style (DIN-class) grotesk for UI, tabular monospace for times, codes, countdowns. Perforation and stub edges drawn in CSS/SVG at one hairline. Standard controls (buttons, tabs, inputs); the world never replaces them. Light by default (phone in sun), dark later. Recognisable with content removed: blue rail, perforated white tickets, amber now-marker.

STORY: The traveller opens a trip and sees the Today strip: next activity, time, place, weather, map link. The planner scrolls tickets by day, edits in place, sees the map beside the timeline on desktop. A viewer knows what they cannot change. Success: no one asks "what's next?" in the group chat.

FIRST VIEWPORT: Trip detail. Mobile 390x844: ultramarine header (back, trip title, dates, member avatar stack), amber-edged Today strip directly beneath it (next activity, mono time, place, map action), then today's ticket expanded with its stub on the right, following days as collapsed tickets with stubs showing day/date/count; solid bottom nav (Trips, New, Account) with 44px targets. Desktop >=992: left rail nav, centre timeline of tickets, right map column; primary action "Add activity" sits in the open ticket, visible, not behind a menu.

FORM: Seed none (pinned). Pinned by the user in their words: "Tiket Perjalanan" (chosen from the critique's three directions) and confirmed on the brief: "Kunci brief". Roll assigned a different world; the pin overrides it. Position on candidate list: 2 of 3.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Phases
1. Foundation: tokens, bilingual i18n (small own provider, no new dependency), shell, auth pages, trip list, trip detail with Today strip and stub tickets.
2. Forms and behaviour: item/day/trip/member/account forms; F8, F9, F15, F16, F17 fixes; focus and contrast; reorder in place.
3. Backend-dependent: invite link, filters, duplicate day, offline cache.

## Unresolved
Default language and where the choice persists (device first). Dark theme. Exact faces and hex values, resolved in the first build and recorded in DESIGN.md.
