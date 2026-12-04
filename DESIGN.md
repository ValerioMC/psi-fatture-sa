---
name: PSI Fatture
description: A calm desk of lavender-white paper sheets and indigo ink, for a psychologist's invoices.
colors:
  canvas: "#f3f2fa"
  surface: "#f8f7fd"
  surface-raised: "#ffffff"
  surface-sunken: "#e9e7f6"
  surface-hover: "#efeefa"
  border: "#e0ddf0"
  border-strong: "#c7c3e3"
  text: "#1a1735"
  text-muted: "#4a4669"
  text-subtle: "#625e84"
  accent: "#4540b8"
  accent-strong: "#2c238c"
  accent-ink: "#ffffff"
  safe: "#1f7350"
  warn: "#9e5708"
  danger: "#b4372a"
  dark-canvas: "#100f1c"
  dark-surface-raised: "#1c1a30"
  dark-text: "#eeedf8"
  dark-accent: "#aeaaff"
typography:
  display:
    fontFamily: "Newsreader Variable, Iowan Old Style, Georgia, serif"
    fontSize: "1.875rem"
    fontWeight: 500
    lineHeight: "2.2rem"
    letterSpacing: "-0.018em"
  headline:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: "1.5rem"
  figure:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: "1.85rem"
    letterSpacing: "-0.02em"
    fontFeature: "'tnum'"
  body:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "1.375rem"
  label:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: "1.1rem"
  mono:
    fontFamily: "Geist Mono Variable, ui-monospace, SF Mono, Menlo, monospace"
    fontSize: "0.8125rem"
    letterSpacing: "0.02em"
rounded:
  control: "9px"
  card: "14px"
spacing:
  control: "2.25rem"
  control-sm: "1.875rem"
  row: "2.75rem"
  sidebar: "15.5rem"
  gutter: "clamp(1.25rem, 2.4vw, 3rem)"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.control}"
    height: "{spacing.control}"
    padding: "0 14px"
  button-primary-hover:
    backgroundColor: "{colors.accent-strong}"
  button-secondary:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    height: "{spacing.control}"
    padding: "0 14px"
  field:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    height: "{spacing.control}"
    padding: "8px 12px"
  sheet:
    backgroundColor: "{colors.surface-raised}"
    rounded: "{rounded.card}"
    padding: "20px"
---

# Design System: PSI Fatture

## Overview

**Creative North Star: "The Quiet Ledger"**

A calm desk with paper sheets on it. The canvas is lavender mist, each card is a white sheet with a
lit top edge, and everything that matters is set in indigo ink: the one accent, the headings' serif,
the tinted shadows. The system comes from the app's icon, an indigo plate with a lavender Ψ, and
every neutral carries a trace of that indigo so text, borders and shadows belong to one family.

It is an Operate surface: a psychologist closes the month in a few minutes, sometimes anxiously.
Density is moderate (14px body, 44px rows), figures are tabular and large where they decide
something, and colour means state only. Decoration is limited to a faint paper grain and two
ambient lights behind the canvas.

The owner chose this direction over a deep-indigo restyle: it is refined, not replaced.

**Key Characteristics:**
- One accent (indigo) for selection, primary action and focus; status colours for state only.
- Serif display headings (Newsreader) over a sans interface (Geist); tabular figures for money.
- Sheets at rest barely off the canvas; shadows are cast in indigo, never grey.
- Light and dark themes cut from the same plate: dark deepens the indigo and lifts the ink.
- All text above 4.5:1; focus is always a 2px accent outline.

## Colors

A lavender-and-indigo palette with three status colours. Text, borders and shadows are tinted; there
is no pure grey or pure black.

### Primary
- **Plate Indigo** (#4540b8; dark #aeaaff): the only accent. Selected nav item, primary button,
  focus ring, checked box, the active bar of a hovered table row.
- **Deep Plate** (#2c238c; dark #cbc8ff): pressed and hover state of the accent.

### Neutral
- **Lavender Mist** (#f3f2fa): the canvas behind everything.
- **Pane** (#f8f7fd): sidebar and sticky header.
- **Sheet White** (#ffffff): cards, dialogs, row groups.
- **Sunken Well** (#e9e7f6): segmented track, table head, code, notes.
- **Hover Wash** (#efeefa): row or control under the pointer.
- **Hairline** (#e0ddf0) and **Control Edge** (#c7c3e3): borders of equal rank and of controls.
- **Indigo Ink** (#1a1735), **Body Ink** (#4a4669), **Chrome Ink** (#625e84): the three text tiers.
  Chrome ink is for counts, hints and timestamps only.

### Status
- **Paid Green** (#1f7350), **Waiting Amber** (#9e5708), **Overdue Red** (#b4372a): paid or done,
  issued and waiting, overdue or destructive. Each has a derived 10–12% wash and a 30% line.

### Named Rules
**The One Ink Rule.** Indigo is the only colour for "you are here" and "this is the action". A second
accent is a defect.

**The State-Only Rule.** Green, amber and red appear only to say what happened to an invoice, a
submission or a threshold; never as decoration.

## Typography

**Display Font:** Newsreader Variable (with Iowan Old Style, Georgia)
**Body Font:** Geist Variable (with system-ui)
**Mono Font:** Geist Mono Variable, for fiscal codes, file names and server addresses

**Character:** a quiet literary serif for titles and the person's name on an invoice, over a precise
neutral sans that disappears into the task.

### Hierarchy
- **Display** (500, 30px/35px, -0.018em): page titles, dialog titles, the patient's name on an invoice.
- **Headline** (600, 17px/24px): card titles.
- **Figure** (600, 24–40px, -0.02em, tabular): the numbers that decide something.
- **Body** (400, 14px/22px): everything else.
- **Label** (500, 12px, ordinary case, chrome ink): names of values. Never uppercase, never tracked.

### Named Rules
**The Tabular Rule.** Any digit that sits in a column or updates live uses tabular figures.

## Layout

Fixed 248px sidebar and a fluid working area whose gutter breathes with the window
(`clamp(1.25rem, 2.4vw, 3rem)`); content stops growing at 124rem. Side-by-side columns depend on the
width of the content area, not the window: container queries on `pane`, `settings` and `section`. The
side column drops below before the main fields narrow. A page's grids switch on the pane's width
(`@min-[44rem]/pane:grid-cols-2`), never on the window's (`md:`, `xl:`), because the sidebar takes
248px of it. One row height for lists (44px) and one control
height (36px, 30px small). Window minimum: 900x600.

**Page rhythm.** Every page header is one height, `--spacing-header` (76px), content centred in it,
whether it carries a kicker, a back link, a subtitle (one line, truncated, full text in its tooltip)
or only a title. Below it: 24px (`pt-6`) to the first block, 20px (`gap-5`, `space-y-5`) between cards,
20px under a summary strip and 12px under the filters line (`mb-5`, `mb-3`), 48px (`pb-12`) at the foot, or
112px (`pb-28`) where a floating bar can cover the last row. A side card that stays in view sticks at
`top-24`, 20px under the header. A form group's title is set like a card's (`text-md`, semibold).

**Sidebar at narrow widths.** At 248px it takes 27% of a 900px window and truncates
patient names in the lists beside it. Below a window width of 1100px the sidebar becomes a 72px icon
rail: each place is its icon with its name as accessible name and tooltip, a count badge sits on the
icon's corner, search and "Nuova fattura" become icon buttons, the profile is its avatar, the
threshold card is gone (the dashboard shows it). The breakpoint is the `rail` variant in `style.css`;
the width is the `--spacing-sidebar` token, which the media query points at `--spacing-rail`, so the
floating bars centred against it follow. In a window under 700px tall the threshold card is also hidden.

**Zoom.** Text zoom behaves like a smaller window: at 150% the 900x600 window is 600x400 CSS pixels,
so the rail and the pane's own container queries decide the layout. A table under 40rem of pane also
moves its status under the name (`.col-compact`), and a segmented control wider than the pane scrolls
along its own axis. The A4 print uses `@page` margins of 10/13/12mm, not padding, so every page of a long
invoice has margins; the lines table repeats its header and breaks between rows, never inside one.

## Elevation & Depth

A hybrid: sheets rest on the canvas with a hairline and a faint shadow, and gain depth by state.
Dark mode uses lighter surfaces as they come forward.

### Shadow Vocabulary
- **Rest** (`0 1px 1px rgb(shade/.04), 0 2px 8px -2px rgb(shade/.08)` plus a 1px lit top edge): every card.
- **Lift** (`0 1px 2px rgb(shade/.07), 0 8px 24px -12px rgb(shade/.2)`): an interactive card on hover.
- **Modal** (`0 2px 6px rgb(shade/.08), 0 32px 72px -20px rgb(shade/.36)`): dialogs.
- **Glow** (accent ring + soft accent halo): focus emphasis on a chosen tile.

`shade` is the indigo triple `34 28 110` (dark: `4 3 14`).

### Named Rules
**The Indigo Shadow Rule.** Shadows are cast in the plate's indigo, never in grey or black.

## Motion

Motion explains a change of state and nothing else: a dialog or popover arriving, a panel opening in
place, a row entering, leaving or reordering, a toast, a seal changing (the paid stamp, the issued ring
drawing itself), the sent mark of an email, the value of a bar. Navigating between pages, switching a
tab or a settings section, filtering and paging are instant, and a page does not stagger its cards in.

Two moments go beyond the named transitions, both on state changes only. A dialog opens out of the
control that opened it and folds back into it on close (`src/common/lib/dialogMotion.ts`: transform and
opacity, 300ms in, 180ms out; with no control to grow from it rises in place). On the Dashboard a change
of year keeps the page and the figures glide to their new values (`useTweenedNumber`, 300ms) while the
bars and the meter move to their new size; the first load does not animate. In Sistema TS an invoice that
has just been queued fades out of the pending table and the rows below glide up (`useRowFold`); the list
follows the send as the backend settles each invoice, and a status badge that changes cross-fades.

Durations are tokens in `src/style.css`: `--duration-feedback` 120ms (hover, press, every exit),
`--duration-state` 180ms, `--duration-enter` 240ms (dialog panel, toast), `--duration-glide` 300ms
(a bar, the nav marker). The named transitions (`pane`, `dialog`, `popover`, `list`, `swap`, `rise`) are
the only ones components use; an exit is shorter than its entrance. Only opacity and transform
travel, apart from the meters and the segmented control's thumb, whose size or position is the value.

Nothing loops except waiting (spinner, skeleton, the three dots, the Sistema TS beam) and nothing
animates on its own while a state holds: an overdue seal is red, it does not breathe.

**The Reduced-Motion Rule.** With reduced motion nothing travels or resizes: transitions keep only
opacity and colour, the drawn and landing animations jump to their end state, loops stop, and the
Lenis smooth scroll is off, also when the setting changes while the app is open
(`src/common/lib/motionPreference.ts`).

## Shapes

Two radii only: 14px for a sheet, 9px for anything pressed or typed into. Avatars and badges are
fully round. Fields are recessed (hairline plus a faint inner shadow); sheets are raised.

## Components

### Buttons
- **Shape:** 9px radius, 36px high (30px small), 14px side padding, weight 500.
- **Primary:** Plate Indigo with a faint top-lit gradient; hover deepens to Deep Plate; pressed moves 1px.
- **Secondary:** Sheet White, Control Edge border. **Ghost:** muted text, wash on hover.
- **Filled status marks** (the step check in onboarding, the monthly stamp): `safe` fill with `safe-ink` text, white on light and deep green-black on dark, for the same reason as `danger-ink`.
- **Danger:** Overdue Red fill with `danger-ink` text (white on light, deep red-black on dark, as the lifted red is too pale for white); **danger-quiet** is text that turns red on hover.
- **Outcome buttons** (`ActionButton`) show their result in the button: paper plane out, three dots, a
  drawn check.

### Cards / Containers
- **Corner Style:** 14px. **Background:** Sheet White. **Border:** Hairline. **Padding:** 20px.
- Interactive cards rise 1px on hover with the Lift shadow.

### Inputs / Fields
- **Style:** recessed, 9px, Control Edge border, 36px high; placeholder in chrome ink.
- **Focus:** the border takes 62% of the accent and a 3px 16% halo opens; never a second outline.
- **Error:** the tint switches to Overdue Red and the message replaces the hint (one line of help at a time).

### Notifications
- Toasts stack bottom-right and leave by themselves (3.2s success, 4s info, 7s error; an action adds 3s).
  One under the pointer or holding keyboard focus stays until it is left, then gets its full time again.

### Navigation
- Sidebar on Pane: search with ⌘K, a primary "Nuova fattura" button, grouped items with count badges,
  a threshold meter and the profile at the foot. The active item is a Sheet White chip with an accent bar.

### Tables
- Header on the sunken tone, 12px chrome-ink labels, hairline rows of 44px. The hovered row gets a
  hover wash and a 2px accent edge at its start; a selected row takes the accent wash.
- Every cell has 0.75rem of side padding, so neighbours never touch; a view widens its outer cells
  with `pl-*` / `pr-*`.
- **Row actions** (edit, delete): put them in an element with `.row-actions`. They are invisible at
  rest and appear on row hover, on keyboard focus inside the row, or when the row is selected. They
  keep their space, so nothing shifts. Where there is no hover (touch), they are always shown.
- **Narrow tables keep the key columns and never clip an action.** Which columns are key is the
  view's decision; the rest are marked and the pane's width, not the window's, hides them:
  `.col-secondary` leaves when the pane is under 48rem, `.col-tertiary` until it is 80rem (a 900px
  window has a 41rem pane, a 1200px one 59rem, a 1600px one 84rem). `.col-folded` is a secondary value
  moved under a main cell (the issue date under the number, the delivery chips under the patient's
  name), shown only while `.col-secondary` is gone.
  The name column (`w-full` on its header, `max-w-0` on its cell, `truncate` inside) is the one that
  absorbs the slack; every other column's content is capped, so a long name, email or service title
  ends in an ellipsis instead of pushing the actions out. A table that still does not fit drops
  another column; it is never allowed to scroll sideways or cut off its last column.

### Delivery chips and paging
- `DeliveryChip`: one delivery channel of an invoice (Sistema TS, email) as a labelled chip: green with
  a check when done, warm with a clock while waiting, red with an alert when it failed, quiet with a
  dash when not started. The label and the tooltip name the channel; colour never carries it alone.
- `PaginationBar`: under a list longer than 10 rows: rows per page (10, 25, 50, 100; 25 by default),
  "1–25 di 305" and page numbers. A change to the filters or the page size goes back to page 1; the
  selection outlives a page change, and the header checkbox ticks only the rows on screen.

### Dialogs and the pinned action
- `AppDialog` is a column: the title and the footer actions stay in view and only the body scrolls, so
  the button that sends or confirms is reachable in a 600px window.
- The main action of a screen and the total it acts on stay in view at every width. Where a side column
  gives way to the list (the monthly invoicing under a 64rem pane), they become a bar pinned to the
  window's bottom (`MonthlyGenerateSummary`, variant `bar`); the confirmation names the issue date.

### Summary strip
- `SummaryStrip`: the figures that sum up a list (invoices, patients, services, Sistema TS) in one sheet divided
  by hairlines, label above value above one hint line. Two columns in a pane under 44rem, one row
  above. It replaced the rows of stat tiles on list pages so the list starts in the first screen.
  The hint takes a tone only to report a state ("2 fatture scadute" in red). No sparklines or bars
  inside it: a figure that needs an instrument belongs on the dashboard.

### Signature components
- **Invoice seal:** a drawn mark for draft, issued (an arc towards the due date), paid, overdue,
  cancelled; lands with a short overshoot.
- **Segmented control:** sunken track with a raised thumb.
- **Dashboard instruments:** figure tiles, a monthly bar chart with a hatched "to collect" bar, a
  threshold meter with a projection.

## Do's and Don'ts

### Do:
- **Do** use tokens from `src/style.css` for every colour, radius, shadow and z-index.
- **Do** keep indigo as the single accent and use status colours only for state.
- **Do** write money and counts with tabular figures; show totals as the backend returns them.
- **Do** make the next step visible: the pending submission, the missing credential, the monthly close.
- **Do** keep destructive actions explicit, with a dialog that says what is lost and what is kept.
- **Do** respect reduced motion; motion explains a change of state and stays under about 250ms.

### Don't:
- **Don't** use Tailwind's stock palette: it is disabled on purpose.
- **Don't** add a third radius, a fourth shadow or a second accent.
- **Don't** use tracked uppercase labels, gradients as decoration or side-stripe card borders.
- **Don't** show prices, plans or upgrade prompts: the app is free.
- **Don't** hide the one action the task needs below a long list at narrow widths.
