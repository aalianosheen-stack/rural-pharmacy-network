# Rural Pharmacy Network: demo app (v2, artistic edition)

## How to open it (no install needed)
Double-click **Rural_Pharmacy_Network_App.html**. It opens in Chrome or Edge and works offline.
Choose a pharmacy and type the demo PIN **1234**.

## What's new in v2
Illustrated golden-hour village scenes (night version in dark mode) · animated map where motorbike dots travel active deliveries · count-up numbers and a network-health ring · QR pickup codes and QR invoices · first-time welcome tour · CSV stock import with checks and preview · Impact page with badges and a one-tap Friday WhatsApp report · live demo mode (pretend neighbour requests every ~25 s) · large-text mode · voice search (Chrome and Edge, needs internet) · confetti on hand-over · keyboard shortcuts (press ?). Fonts are built in, so it looks the same offline.

The old version is kept as `Rural_Pharmacy_Network_App_v1.html`.

## 2-minute demo for judges (same story as the pitch video)
1. Sign in as **Usman Medical Store** → Home shows that Augmentin is out of stock.
2. Click **Find in network**. Bilal Pharmacy is the best match (near, and its stock would otherwise expire). Click **Request transfer** and **Send**.
3. **Lock / switch store** → sign in as **Bilal Pharmacy** → Requests → **Accept** → **Mark ready for pickup**.
4. Switch back to Usman → Requests → My requests → read the **pickup code** that the assistant carries.
5. Switch to Bilal → **Confirm hand-over** → type the code. The stock moves by itself and an **invoice** is created.
6. Show **Impact** (badges and the WhatsApp report), the **Network Map**, and the **اردو** button.
7. Tip: before a live demo, turn on **Settings → Live demo mode** so new requests arrive by themselves.

## What is inside
Dashboard · Find (smart match score) · Requests with step tracker and pickup code · My Stock (add, edit, remove with undo, CSV) · Expiry Exchange · Smart Insights (reorder, forecast, expiry risk) · Network Map · Invoices · Members · Settings (Urdu/English, dark mode, auto-lock, backup and restore, audit log) · Ctrl+K search · notifications.

## Honest limits
- Demo data only. The PIN lock is a demo, not real security. Data is saved in one browser.
- A live launch needs a secure server with real accounts, an encrypted database and backups.

## For a developer (the `app_source` folder)
`npm install` → `npm run dev` (live preview) · `npm test` (12 logic tests) · `npm run build` (makes the single HTML file).
Stack: React 18, TypeScript, Tailwind CSS, Vite.
