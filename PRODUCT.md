# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary users are flexible: any audience, not one niche. Confirmed by the owner as "fleksibel untuk semua kalangan". Trips are shared: an owner plans, editors co-edit, viewers follow. People plan on desktop and use the plan on a phone while travelling, so both are first-class (owner chose balanced). The UI is bilingual (Indonesian and English); users choose their language.

## Product Purpose
Yourz Itinerary is a shared trip planner. A trip holds days; each day holds timed activities with a place, optional coordinates, cost estimate and notes. Members join by registered email with a role. Success: a group opens the trip and knows what happens next, and the planner can build and change the plan without friction.

## Positioning
Not yet defined. Left open on purpose; do not invent a differentiator or comparison claim.

## Operating Context
- Planning at a desk, reading on a phone, sometimes with poor signal abroad.
- Currency IDR by default (trip carries a currency code); dates and numbers use id-ID formatting.
- Role-gated actions: owner, editor, viewer. The UI hides what a role cannot do.
- Runs as a React + Vite SPA against the Go/Gin API in this repo (`/api`, JWT auth, Google sign-in).

## Capabilities and Constraints
- Existing features: auth (login, register with optional OTP, forgot/reset password, Google sign-in, sessions), trip CRUD, members and roles, itinerary days and items, drag-free reorder page, per-item weather, Google Places autocomplete, map overview, coordinate picker, Unsplash cover photos.
- Must keep: Google Maps, Unsplash photos and weather data integrations.
- Bilingual: the product ships in Indonesian and English with a user-selectable language (owner decision). Every user-facing string must exist in both; no screen mixes the two by accident. Default language, persistence (per account vs per device) and which locale formats dates, numbers and currency are undecided.
- Backend changes (invite links, filters, duplicate day, offline sync) are possible but go through the Go service and are a separate phase from the frontend redesign.
- Undecided: offline strategy, invite-by-link design, per-person cost split.

## Brand Commitments
Name "Yourz Itinerary" and the current favicon. No other binding brand assets or voice rules were stated. Existing login hero (green, amber, route line) is incumbent evidence, not a commitment.

## Evidence on Hand
- Source: `frontend/` (React 19, Vite 8, react-leaflet, Google Maps API, lucide-react), tests in `frontend/src/**/*.test.*`.
- Critique findings F1-F32 from the 2026-12-08 review (in conversation; no snapshot saved).
- No testimonials, usage data, user counts or brand guidelines exist. Do not fabricate any.

## Product Principles
1. The plan answers "what is next?" before anything else.
2. One shared source of truth for the whole group, with permissions that are obvious.
3. Usable one-handed on a phone and efficient at a desk; neither is a stretched copy of the other.
4. Plain language in both Indonesian and English, plain errors, no developer-speak shown to travellers.
5. Fail soft: weak signal or a failed map or weather call never hides the plan itself.

## Accessibility & Inclusion
Target WCAG AA: text contrast 4.5:1, 44px touch targets, visible keyboard focus, reduced-motion respected. Audience is broad ("semua kalangan"), so legibility in bright sun and for older users matters.
