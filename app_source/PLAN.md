# PLAN — Rural Pharmacy Stock Sharing Network (demo app)

**Archetype:** B2B marketplace / inventory network · **Target:** web, single offline file · **Stack:** Vite + React + TypeScript + Tailwind CSS, local mock data saved in the browser.

## Daily workflow (the one that matters)
1. Pharmacist A is out of a medicine → searches the network.
2. App ranks nearby member stores (distance, quantity, sooner-expiry first = less waste, trust rating) and shows the best match.
3. A sends a transfer request (normal / urgent). B gets a notification.
4. B accepts (stock is reserved) → marks "Ready for pickup".
5. A's pharmacy assistant collects. B types A's 4-digit pickup code to confirm the hand-over.
6. Stock moves between the two stores by itself, and an invoice is created.

## Screens
Lock / sign-in (pick store + PIN) · Dashboard · My Stock · Network Search · Requests (incoming / outgoing, timeline) · Expiry Exchange (surplus near-expiry stock) · Smart Insights (reorder, forecast, risk) · Network Map · Invoices · Members · Settings (language, theme, backup, audit log, reset)

## Modern features
English / Urdu with right-to-left layout · dark mode · Ctrl+K command palette · notification centre · toasts with undo · smart match score · FEFO (first-expiry-first-out) · demand forecast (trend line) · reorder suggestions with "borrow from network" saving · pickup code (OTP-style) hand-over · auto invoices · CSV export · JSON backup / restore with validation · audit log · auto-lock after inactivity · offline indicator · responsive (phone bottom bar, desktop sidebar) · accessible controls.

## Rules built in (from the pilot)
No patient data anywhere · narcotics, psychotropics and cold-chain items are locked and cannot be shared · invoice for every transfer · members can leave anytime.

## Non-goals (this version)
No real server, real accounts, payments, SMS/WhatsApp sending, or cloud database. Demo PIN lock only — not real security. Data lives in one browser.

## Phases
Mock data → screens → states (empty / filtered / edited / completed) → review (typecheck, unit tests, build, screenshots desktop+phone, security pass).

---
# v2 — "artistic" upgrade (28 Nov 2026)
**Design idea:** the app looks like the pitch video — golden-hour Punjab village, green pharmacy boards, amber network lines.
- Illustrated village scene (sun, fields, pharmacies joined by amber links) on sign-in and Home.
- Map becomes an illustrated landscape (fields, Indus), with motorbike dots travelling active routes.
- Count-up numbers, network-health ring, sparklines. Fonts built into the file (works offline).

**New features:** QR pickup code + QR on invoices · first-time guided tour · CSV stock import with preview and checks · Impact page (badges, patients helped, money saved) + one-tap Friday WhatsApp report · live demo mode (simulated neighbours) · large-text mode · voice search (where the browser supports it) · confetti on hand-over · keyboard-shortcut help (?).

**Quality gate:** broken-link sweep (every button / link / page), all pages in English + Urdu + dark + phone, full transfer flow, zero console errors, security pass.
**Non-goals unchanged:** no server, no real accounts, no patient data.
