# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
A freelance psychologist or psychotherapist working alone, mostly in the *regime forfettario*, who
invoices their own patients. They open the app on a laptop at their desk: the dashboard often, the
agenda around sessions, and the monthly invoicing once a month. They are not accountants and not
technical; the app handles money, health data and legal deadlines on their behalf.

## Product Purpose
PSI Fatture is a desktop invoicing tool for Italian psychologists (macOS and Windows, a Tauri app
whose interface is rendered by a web view). It turns the sessions in the agenda into invoices, keeps
the forfettario threshold in view, reports paid health expenses to the Sistema Tessera Sanitaria,
and emails the invoice PDF to the patient. Success is a month closed in a few minutes, with no
rejected submission and no surprise at the threshold.

## Positioning
- **Sistema TS built in.** Paid invoices are sent straight to Sogei's Sistema TS from the app, with
  deadlines, replacement and cancellation.
- **Local and private.** The data is a SQLite file on the user's computer; no cloud account and no
  third-party service sees patient data. Passwords and the PIN are encrypted on the machine.
- **Free.** No account and no subscription.
- **Made for psychologists.** ENPAP 2%, stamp duty, patient consent for the Sistema TS, the agenda
  feeding the monthly invoices, and free PEC from psypec.it.

## Operating Context
Used on a laptop (default window 1200x800, minimum 900x600), in light or dark theme, offline for
everything except the Sistema TS and email. Invoices are printed or saved as A4 PDF. The window is
dragged by its headers on macOS (overlay title bar). Keyboard shortcut: ⌘K / Ctrl K.

## Capabilities and Constraints
- Screens: dashboard, agenda, patients, services, invoices (list, form, detail, monthly, PDF),
  Sistema TS, settings (profile, invoicing, email, Sistema TS, data and backup, appearance, legal,
  version), onboarding, terms of use.
- All user-facing text is Italian. Legal and fiscal wording is factual copy and is not rewritten
  without the owner's approval.
- Totals are computed only by the backend; the interface never recomputes them.
- Terms of use must be accepted before any other screen opens.
- The app is free (the terms of use call it "un'app desktop gratuita"). Screens never show prices,
  plans, trials or upgrade prompts.

## Brand Commitments
- Name: PSI Fatture. Mark: the indigo plate with a lavender Ψ.
- Voice: calm, reassuring, plain Italian, informal "tu". Fiscal jargon is explained; an error says
  what to do next.
- Owner's wish for the interface: modern, attractive, contemporary.
- The existing visual system "Indaco e lavanda" (`src/style.css`) is kept and refined, not replaced
  (owner's choice, 2026-12-04: the "Quiet Ledger" direction over a deep-indigo restyle).

## Evidence on Hand
- The public site https://www.psifatture.it and its source in `../psi-fatture-brochure`.
- Demo data and screenshots generated from `scripts/screenshots/` (no real patient data exists in
  the repository and none may be fabricated into testimonials).
- No customer quotes, press or benchmarks.

## Product Principles
1. The user is never left unsure whether money, a deadline or a patient record is safe.
2. Calm over clever: the interface lowers the stress of fiscal tasks.
3. The next step is always visible: the monthly close, the pending Sistema TS submission, the
   missing credential.
4. Private by default: nothing leaves the machine except what the user sends.
5. Dense and quick for the daily path, gentle and explicit for the rare, irreversible ones
   (restore a backup, cancel a submission).

## Accessibility & Inclusion
Text contrast of at least 4.5:1 in both themes (already held by the tokens, per the README), full
keyboard use, and respect for reduced motion. No further product-specific requirement was
confirmed.
