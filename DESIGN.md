---
name: Yourz Itinerary
description: A shared trip planner built as a field journal you carry: teal bookcloth cover, dotted cool-white pages, ballpoint ink, washi-tape day tabs and a yellow highlighter for "now".
colors:
  field: "#0f5c57"
  field-deep: "#0a403c"
  field-light: "#dceeea"
  on-field: "#f4fbf9"
  paper: "#fbfcfd"
  soft: "#eff4f7"
  hairline: "#cfd8e3"
  ink: "#1d2f5a"
  body: "#2c3c63"
  muted: "#52607e"
  now-highlighter: "#ffe66d"
  stamp: "#b43e1b"
  danger: "#b3202f"
  washi-coral: "#f08a75"
  washi-mustard: "#e8b93c"
  washi-sky: "#7fb8dc"
  washi-leaf: "#7cc08a"
typography:
  display:
    fontFamily: "Gaegu, Segoe Print, Bradley Hand, cursive"
    fontSize: "clamp(2.4rem, 9vw, 3.75rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Gaegu, Segoe Print, Bradley Hand, cursive"
    fontSize: "clamp(1.9rem, 6vw, 2.6rem)"
    fontWeight: 700
    lineHeight: 1.05
  title:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "1.1rem"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.3
  data:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.95rem"
    fontWeight: 700
    lineHeight: 1.3
rounded:
  page: "0.25rem"
  control: "0.4rem"
  sm: "0.5rem"
  md: "0.875rem"
  pill: "999px"
spacing:
  1: "0.25rem"
  2: "0.5rem"
  3: "0.75rem"
  4: "1rem"
  6: "1.5rem"
  8: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.field}"
    textColor: "{colors.on-field}"
    rounded: "{rounded.control}"
    padding: "12px 24px"
    height: "52px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "12px 24px"
    height: "52px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-field}"
    rounded: "{rounded.control}"
  input:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "12px"
    height: "52px"
  journal-tab:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.ink}"
    rounded: "0.6rem 0.6rem 0 0"
    height: "3.5rem"
  journal-tab-selected:
    backgroundColor: "{colors.paper}"
    height: "4rem"
  journal-page:
    backgroundColor: "{colors.paper}"
    rounded: "0 0.6rem 0.6rem 0.6rem"
    padding: "1.25rem 1rem 1.25rem 1.75rem"
  form-card:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.page}"
    padding: "18px"
  cover-header:
    backgroundColor: "{colors.field}"
    textColor: "{colors.on-field}"
    rounded: "0 0 1.25rem 1.25rem"
  stamp:
    textColor: "{colors.stamp}"
    rounded: "0.25rem"
    padding: "0.05rem 0.5rem"
---

# Design System: Yourz Itinerary

## Overview

**Creative North Star: "Jurnal Lapangan" (the field journal)**

A trip is a notebook you carry. A saturated teal bookcloth cover owns the chrome (shell rail or bottom bar, page headers). Inside, pages are cool white with a faint ballpoint-blue dot grid, never cream. Each day is a page reached by an index tab in a washi-tape colour; items are written lines with mono times; "now" is a yellow highlighter stroke; a small bookmark ribbon marks today. Photos and form cards are taped in with a washi strip and a slight fixed tilt.

The world dresses standard controls and never replaces them: buttons, inputs, selects, menus and dialogs behave as expected, with 44px minimum targets and a visible 2px focus ring. Handwriting is reserved for trip titles, day headings and margin notes; all UI and data stay in a plain humanist sans, with tabular mono for times and costs.

Density is calm and phone-first: a 760px reading column on mobile and tablet, a 1180px notebook-plus-map layout on desktop with a fixed teal left rail.

**Key Characteristics:**
- Teal cover (field) carries 30-60% of chrome; pages stay cool white with a dot grid.
- Ballpoint-blue ink (ink, body, muted) for all text; no pure black.
- Four washi colours identify days and avatars; highlighter yellow marks now; stamp red-orange marks state; true red is destructive only.
- Tilt is fixed and small (washi -1.5deg to 3deg, photos -1.5deg, stamps -2deg) and removed under reduced motion.
- Hairline paper shadow on cards; depth stays shallow.

## Colors

A deep teal cover against cool white dotted pages, written in navy ballpoint, with stationery accents used as signals.

### Primary
- **Bookcloth Teal** (#0f5c57): the cover. Shell rail and bottom nav, trip and account headers, auth hero, primary buttons, links, focus ring, active-state ink. Also the action colour.
- **Deep Bookcloth** (#0a403c): active primary state and the darker cover tone.
- **Pale Teal Wash** (#dceeea): reserved light tint of the cover; defined, little used.
- **Cover Linen** (#f4fbf9): text and icons on teal.

### Secondary
- **Highlighter Yellow** (#ffe66d): the "now" marker, selected filter chip, text selection, nav active ribbon, focus halo on journal form fields. Never a surface fill for large areas.
- **Rubber-Stamp Red-Orange** (#b43e1b): state stamps (Selesai, Dibatalkan), today bookmark on a tab, "Hari ini" label. State only.

### Tertiary (washi tape)
- **Coral** (#f08a75), **Mustard** (#e8b93c), **Sky** (#7fb8dc), **Leaf** (#7cc08a): day-tab identities cycling in that order, avatar fills, taped strips on cards and dialogs. Text on washi is always ink.

### Neutral
- **Cool Page** (#fbfcfd): every page and card surface, under the dot grid.
- **Soft Margin** (#eff4f7): inactive tabs, input rest fill, auth/form wells.
- **Hairline** (#cfd8e3): borders, dashed line separators.
- **Ballpoint Ink** (#1d2f5a): headings and primary text; dot grid derives from it at 16% alpha.
- **Body Ink** (#2c3c63) and **Muted Ink** (#52607e): body copy and secondary text.
- **Danger Red** (#b3202f): destructive buttons, danger dialogs, error text and retry borders only.

### Named Rules
**The Highlighter Rule.** Yellow means "now" or "selected" and nothing else. If it is not marking the present, it is not yellow.
**The Stamp-Ink Rule.** Red-orange is for state stamps and the today bookmark. Destructive is true red. The two never swap.
**The Cool Paper Rule.** Pages are cool white with a dot grid, never cream or tinted warm.

## Typography

**Display Font:** Gaegu (with Segoe Print, Bradley Hand, cursive)
**Body Font:** Nunito Sans (with system-ui, sans-serif)
**Label/Mono Font:** JetBrains Mono (with ui-monospace)

**Character:** A handwritten pen for names of things (trips, days, margin notes) over a friendly humanist sans for everything functional, with mono giving times and costs the feel of a logbook column.

### Hierarchy
- **Display** (700, clamp(2.4rem, 9vw, 3.75rem), 1): trip title on the cover; auth hero scales to 4rem. Trip list title uses clamp(2.4rem, 9vw, 3.4rem).
- **Headline** (700, clamp(1.9rem, 6vw, 2.6rem), 1.05): open day heading on a journal page; trip-card titles 1.9rem; form and account page titles clamp(2.2rem, 8vw, 3rem).
- **Title** (700, 1.1rem, 1.3, Nunito Sans): item names on written lines; section headings in forms use handwriting at 1.5-1.6rem.
- **Body** (400, 1rem, 1.45): descriptions; inputs 15px. Margin notes on lines are handwriting at 1.3rem.
- **Label** (700-800, 0.75-0.875rem): filters, nav, field labels at 14px/600-700.
- **Data** (JetBrains Mono, 700 times at 0.95rem, 400 costs and dates at 0.875rem, tabular-nums): times, costs, dates, filter counts.

### Named Rules
**The Pen-And-Print Rule.** Handwriting names things; Nunito Sans operates them; mono counts them. Never set body, buttons, labels or errors in handwriting.

## Layout

Mobile (390px) is a single column in a 760px-max `.app-main` with 16px padding (12px under 360px, 24px from 744px). Bottom nav is a fixed teal bar of three 56px-tall items. From 992px the nav becomes a 180px fixed teal left rail with a handwritten brand and the page shifts 180px; trip detail widens to 1180px and splits into the notebook page (1fr) and a sticky map column (minmax(300px, .8fr)) with a 1.5rem gap. Spacing is a 4px scale (0.25 to 2rem) with 12/14/18/24px used directly in form and card padding. Page lines are three-column grids: 4.5rem time, flexible entry, auto tools; under 480px tools wrap to a full row. Add-line control sits at the end of the open page.

## Elevation & Depth

Hybrid and shallow. Cards sit on paper with a hairline border and one soft paper shadow; cover headers get a wider teal-tinted drop. Dialogs use a large soft shadow over a 50% black scrim.

### Shadow Vocabulary
- **Paper card** (`0 1px 0 rgba(29,47,90,0.06), 0 6px 14px rgba(29,47,90,0.1)`): pages, form cards, trip books, menus.
- **Cover** (`0 8px 18px rgba(10,64,60,0.28)`): teal headers and auth hero.
- **Dialog** (`0 24px 48px rgba(11,42,46,0.25)`): modal card.
- **Photo** (`0 3px 8px rgba(29,47,90,0.18)`): taped photo prints.

### Named Rules
**The Paper-Stack Rule.** Depth comes from hairline borders and a single soft shadow; nothing floats higher than a dialog.

## Shapes

Notebook geometry: pages are barely rounded (0.25rem) with a squared spine side; the cover header has a squared top and a 1.25rem bottom; tabs round only the top (0.6rem). Controls use 0.4rem (journal controls) or 0.5rem (base inputs); cards in lists use 0.875rem. Pills (999px) are for filter chips and avatars. Recurring devices: a dashed inner stitch line 8px inside every teal cover (1.5px, 35% on-field), a torn-edge washi strip (clip-path zigzag ends, 4.5rem by 1.1rem), a pink margin rule 1rem from the page's left edge, and dashed hairline separators between written lines.

## Components

### Buttons
- **Shape:** gently squared (0.4rem), 52px tall (44px in dialogs and form action rows).
- **Primary:** teal fill, linen text, 800 weight.
- **Secondary:** transparent with 1.5px ink border, ink text.
- **Danger:** true red fill; outline variant on account page (2px red border, red text).
- **Text/tertiary:** pill-shaped, muted text, 44px tall.
- **Focus:** 2px teal outline at 2px offset (linen on teal surfaces); journal form fields add a 3px yellow halo.

### Index Tabs and Journal Page
Day tabs are 5.5rem-min, 3.5rem tall, top-rounded, soft fill with a 0.45rem washi strip at the top cycling coral, mustard, sky, leaf. The selected tab is paper, 4rem tall, and merges into the page. Today carries a small red-orange bookmark ribbon; past tabs fade to 72%. The page has a coral margin rule, a handwritten day heading, written lines separated by dashed hairlines, mono times, handwriting margin notes, and a dashed 2px teal "add" control at the end.

### Today Strip / Now Line
A handwritten red-orange "today" label over a mono time, bold place name and underlined teal map link. The highlighted "next" text uses the yellow highlighter underlay (40%-100% gradient).

### Trip Book (list card)
A bound-book card: teal spine on the left with stitched ticks, dot-grid paper, a taped photo (white border, washi strip, -1.5deg) or a teal handwritten initial, handwritten title, mono dates, stacked washi-coloured avatars, and a yellow-highlighted status. Past trips desaturate to 70%.

### Cards / Forms
Paper with dot grid, hairline border, 0.25rem corners, paper shadow, and a sky washi strip tilted 2deg at the top right. 18px padding, 14px gap.

### Inputs / Fields
1.5px ink border, white fill, 0.4rem radius, 52px minimum height (48px on auth). Focus: ink border plus 3px yellow halo. Disabled: translucent grey, muted text. Errors use danger red text and notes; never colour alone.

### Navigation
Teal bookcloth bar (bottom on mobile, left rail from 992px), linen labels at 0.75rem/600, 44px+ targets, active item has a 16% white wash and a yellow ribbon notch. Language switch is a bordered two-button toggle; selected is linen with teal text.

### Dialogs
Paper card with a sky washi strip (coral when destructive, red border), 24px padding, close button 44px, 50% black scrim. Every destructive or session-ending action confirms here.

### Stamp and Avatars
Stamp: 2px red-orange border, uppercase 0.75rem bold, tracked 0.08em, rotated -2deg. Avatars: 36px circles in cycling washi fills with a field-coloured ring and -10px overlap.

## Do's and Don'ts

### Do:
- **Do** keep the teal cover for chrome and headers and cool white dotted paper for content.
- **Do** use handwriting only for trip titles, day headings, cover brand and margin notes.
- **Do** put times, costs and dates in JetBrains Mono with tabular numerals.
- **Do** mark now with the yellow highlighter and state with the red-orange stamp.
- **Do** keep tilts fixed and small (max 3deg on tape, 1.5deg on photos) and remove them under prefers-reduced-motion.
- **Do** confirm every destructive or session-ending action in the dialog.
- **Do** keep 44px minimum targets and the visible 2px focus ring.

### Don't:
- **Don't** use cream or warm paper; pages are cool white.
- **Don't** return to the ticket/perforation look, the listing-grid card layout, or a generic card accordion.
- **Don't** use red-orange for destructive actions or true red for state stamps.
- **Don't** set UI text, buttons or errors in the handwriting face.
- **Don't** let a decorative device replace a standard control.

**Not canonized (defects the build carries, not rules for new surfaces):** `.journal-page-kicker` (uppercase tracked eyebrow above day headings) and the hidden `.auth-kicker`; the hard 3px offset base shadow on buttons (field-deep, and #7d1520 on danger), a craft-floor refusal outside a neobrutalist world, so new surfaces must not inherit it; legacy `!important` overrides, `.ticket-*` class names from the old world, `--font-display` aliasing the UI sans, and mixed hard-coded px values outside the token scale are pre-existing drift.
