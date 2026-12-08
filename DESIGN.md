---
name: Yourz Itinerary
description: A shared trip planner where each day is a perforated ticket on thermal-white paper, under an ultramarine field, with an amber now-marker.
colors:
  field-ultramarine: "#173b9b"
  field-ultramarine-active: "#102a73"
  field-hover: "#294da9"
  on-field: "#ffffff"
  paper: "#f8faff"
  soft: "#eef2f8"
  hairline: "#ccd4e2"
  ink: "#17233e"
  body: "#303d55"
  muted: "#536078"
  stamp-amber: "#f5bd45"
  danger: "#a51e32"
  selection: "#cbd9ff"
typography:
  display:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "clamp(2rem, 5vw, 3rem)"
    fontWeight: 700
    lineHeight: 1
  headline:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.15
  title:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "1.35rem"
    fontWeight: 700
  body:
    fontFamily: "Barlow, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Barlow, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
  mono:
    fontFamily: "Roboto Mono, monospace"
    fontSize: "0.875rem"
    fontWeight: 500
    fontFeature: "tabular-nums"
rounded:
  sm: "0.5rem"
  md: "0.875rem"
  pill: "999px"
spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "6": "1.5rem"
  "8": "2rem"
components:
  button-primary:
    backgroundColor: "{colors.field-ultramarine}"
    textColor: "{colors.paper}"
    rounded: "26px"
    padding: "12px 24px"
    height: "52px"
  button-primary-disabled:
    backgroundColor: "{colors.field-ultramarine-active}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "26px"
    padding: "12px 24px"
    height: "52px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.paper}"
  input:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "12px"
    height: "52px"
  day-ticket:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "0"
  day-ticket-stub-today:
    backgroundColor: "{colors.stamp-amber}"
    textColor: "{colors.ink}"
    width: "116px"
  day-ticket-stub-past:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.ink}"
    width: "116px"
  trip-ticket:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  today-label:
    backgroundColor: "{colors.stamp-amber}"
    textColor: "{colors.ink}"
    padding: "0.3rem 0.55rem"
  shell-nav-link-active:
    backgroundColor: "{colors.on-field}"
    textColor: "{colors.field-ultramarine}"
    rounded: "{rounded.sm}"
    height: "56px"
---

# Design System: Yourz Itinerary

## Overview

**Creative North Star: "The Trip Ticket"**

A trip is a set of tickets. Chrome (the bottom nav on phones, the left rail at 992px and up, the trip header, the auth hero) is a committed ultramarine field. The work surface is cool thermal-white paper (#f8faff) sitting on a pale blue-grey ground. Each itinerary day and each trip in the list is a ticket with a dashed tear-off stub on the right that carries real data in monospace. Amber (#f5bd45) marks "now" and appears only as a field (a 6px edge on the Today strip, the Today label, the stub of today's day ticket), never as text on white.

The system is flat and hairline-driven: 1px borders in #ccd4e2 do most of the structural work, with one soft shadow for lifted elements. Controls stay standard (buttons, inputs, tabs, filter pills); the ticket motif lives in containers, never in controls. Light only; no dark theme exists in the build.

**Key Characteristics:**
- Ultramarine field owns navigation and headers; paper owns content.
- Day tickets: full 1px hairline border, no accent stripe; state lives on the stub (dashed 1px divider in muted, mono countdown, date and count; amber fill for today, pale ground for past).
- Condensed grotesk (Barlow Condensed) for headings, Barlow for UI, Roboto Mono tabular for times, counts, dates, status.
- 44px minimum touch targets everywhere; 2px ultramarine focus ring with 2px offset (white on field).
- Reduced motion collapses all animation and transition to near-zero.

## Colors

A single saturated ultramarine against cool paper neutrals, one amber signal, one red for danger.

### Primary
- **Ultramarine Field** (`field-ultramarine`): shell chrome, trip header, auth hero, primary buttons, links, focus ring, selected filter pills. Same value serves as action and field.
- **Deep Ultramarine** (`field-ultramarine-active`): disabled primary fill and the darker end of the trip-cover gradient.

### Secondary
- **Stamp Amber** (`stamp-amber`): "now" only. Left edge of the Today strip, the Today label background, and the stub of today's day ticket (ink text on all three).

### Neutral
- **Thermal Paper** (`paper`): ticket, card, dialog, sheet and menu surfaces; page `:root` background.
- **Pale Ground** (`soft`): app shell background, input fill, secondary chips and avatar fill.
- **Hairline** (`hairline`): every border and divider, skeleton base.
- **Ink** (`ink`) / **Body** (`body`) / **Muted** (`muted`): primary text, supporting text, metadata and the stub divider.
- **Danger Red** (`danger`): destructive buttons, field errors, retry states, delete menu item.

### Named Rules
**The Amber Is A Field Rule.** Amber is a fill or an edge with ink on it, never text on paper.
**The Red Is Reserved Rule.** Danger red means destructive or error. It does not decorate.

## Typography

**Display Font:** Barlow Condensed (sans-serif fallback)
**Body Font:** Barlow (sans-serif fallback)
**Label/Mono Font:** Roboto Mono (monospace fallback)

**Character:** Signage-style condensed headings over a plain humanist grotesk, with tabular mono wherever a number must line up or be read at a glance. Fonts load from Google Fonts (Barlow 400-700, Barlow Condensed 500-700, Roboto Mono 400-700).

### Hierarchy
- **Display** (700, clamp(2rem, 5vw, 3rem), 1): trip title in the detail header; auth hero uses clamp(2rem, 8vw, 3.5rem) at 1.05.
- **Headline** (700, 1.75rem, 1.15): auth card heading; trips page h1 at 2rem.
- **Title** (700, 1.35rem): ticket day heading; section headings 20px.
- **Body** (400, 15-16px, 1.45): form text, descriptions.
- **Label** (600-700, 12-14px): field labels, buttons (700 at 15px), nav (600 at 0.75rem).
- **Mono** (Roboto Mono, tabular-nums): times, ticket stubs (0.75rem; stub countdown 1.15rem, 1rem at <=480px), trip dates, status, filter counts.

### Named Rules
**The Mono For Data Rule.** Times, dates, counts and countdowns are monospace tabular; prose never is.

## Layout

Mobile first. Phone: single column in `.app-main` (16px padding, 12px at <=360px, 24px from 744px, max 760px), fixed bottom nav (56px links) with padding reserved. At 992px and up: a fixed 180px left rail replaces the bottom bar, and trip detail widens to 1180px with a two-column grid (timeline `1fr`, map `minmax(300px, .8fr)`, map sticky). Spacing steps in use: 4, 8, 12, 16, 24, 32px, with many one-off rem and px values in feature CSS. Stacks gap 14px; forms gap 14px. Trip detail is a stack of header, meta strip, Today strip, then an "Itinerary" heading with the Add day link above the day timeline. The map section is a size container: its pin list sits beside the canvas (1.2fr / .8fr) and stacks below 560px of container width (the 720px viewport query remains as a fallback). At <=480px the day stub narrows to 92px and each ticket item reflows to a two-row grid (time and weather inline, content full width, reorder buttons in a row).

## Elevation & Depth

Predominantly flat: hairline borders and tonal layering (paper on pale ground). One ambient shadow for cards and menus (`box-shadow: 0 4px 12px rgba(23, 35, 62, 0.1)`), a stronger one for modals (`0 24px 48px rgba(0, 0, 0, 0.2)`), and a blue-tinted one under primary buttons (`0 4px 14px rgba(23, 59, 155, 0.2)`). Tickets themselves sit flat.

### Named Rules
**The Hairline Before Shadow Rule.** Separate with a 1px hairline first; reach for a shadow only for floating layers (menus, dialogs, sheets).

## Shapes

Mixed by role. Day tickets are square with a full 1px hairline border; trip list tickets use 14px corners; inputs and nav links 8px; buttons are pills (26px radius) and filter chips fully round (999px); dialogs 24px. The perforation is a 1px dashed muted vertical line at the stub divider. Avatars are circles with a 2px paper ring and -10px overlap.

## Components

### Buttons
- **Shape:** pill (26px radius), 52px tall; text/ghost buttons 44px tall with 999px radius.
- **Primary:** ultramarine fill, paper text, 700 at 15px, padding 12px 24px, soft blue shadow. Pressed scales to 0.96. Disabled switches to the deep ultramarine fill.
- **Secondary:** paper fill, hairline border, ink text.
- **Danger:** red fill with red-tinted shadow, only in destructive dialogs.
- **Text:** muted 14px/800 on transparent, hover ink with 4% black wash.
- **Page create / account actions:** the trips-page "New trip" and account primary/danger buttons are 44px with 8px corners, not pills (shipped inconsistency, see drift).

### Chips / Filters
- 44px tall, 999px radius, hairline border on paper; selected state fills ultramarine with on-field text. Counts inside use mono. The trip-list filter group defaults to Ongoing when one exists. Map day filters are the same pill at smaller type.

### Cards / Containers
- **Day ticket:** paper, full hairline border, no accent edge; a toggle grid of heading and 116px stub (dashed left border, mono countdown/date/count). The stub carries state: countdown reads Today, D-n or H-n, or Done, with an amber stub for today and a pale-ground stub for past days. Past days are collapsed behind a "Past days (n)" disclosure button (44px, hairline, paper) placed after the first ticket group. Open ticket shows items in a 4-column grid (mono time, content, controls) and a visible "Add activity" pill.
- **Trip ticket (list):** paper, hairline border, 14px radius, 150px stub (110px on small phones) holding mono status and cover image or initial on an ultramarine gradient; hover turns border ultramarine.
- **Form / empty card:** paper, hairline border, 14px radius, 18px padding, soft shadow.

### Inputs / Fields
- Pale ground fill, 1px hairline, 8px radius, 52px min height (48px in auth cards, which use paper fill). Focus: ink border plus 1px ink ring and the global 2px ultramarine outline. Errors in danger red text notes. Disabled: 4% black wash, muted text.

### Navigation
- Ultramarine bar fixed at the bottom on phones (Trips, New, Account plus a language switch), 56px links, 0.75rem 600 label; active link inverts to white fill with ultramarine text. At 992px becomes a 180px left rail with horizontal links at 52px. The language switch is a pill-bordered pair of 44px toggles (1px 45% white border, selected toggle inverts to white with ultramarine text), also shown in the auth hero.

### Today Strip
- Paper band under the trip header with a 6px amber left edge, an amber label (ink text), mono time and an underlined action link (44px). The label reads "Today" when the next activity is today and otherwise names that day; with no next activity the band shows a trip-status line (ended, starts in n days, none planned).

### Dialogs and Sheets
- Backdrop black at 50%, paper card 24px radius, slide-up 0.35s on `cubic-bezier(0.16, 1, 0.3, 1)`. Weather sheet rises from the bottom on phones.

## Do's and Don'ts

### Do:
- **Do** keep chrome in ultramarine (#173b9b) and content on paper (#f8faff) with hairline (#ccd4e2) borders.
- **Do** set times, dates and counts in Roboto Mono tabular.
- **Do** use amber only as a fill or edge with ink text, and only for "now" (Today strip, Today label, today's ticket stub).
- **Do** put a day's state on its stub (countdown, amber or pale fill), keeping the ticket border a plain hairline.
- **Do** give every control a 44px minimum target and keep the 2px focus ring (white on field).
- **Do** use `cubic-bezier(0.16, 1, 0.3, 1)` for transitions and honor `prefers-reduced-motion`.

### Don't:
- **Don't** use red for anything but destructive and error states.
- **Don't** put amber text on white or paper.
- **Don't** turn buttons, tabs or inputs into ticket shapes; the ticket motif stays in containers.
- **Don't** lay trips out as a destination gallery or a generic card accordion.
- **Don't** add an uppercase eyebrow/kicker label to new surfaces.
- **Don't** put an accent stripe on a ticket edge; state belongs on the stub.
