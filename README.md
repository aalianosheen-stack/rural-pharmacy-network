# Rural Pharmacy Stock-Sharing Network

![Status](https://img.shields.io/badge/status-working%20prototype-orange) ![React](https://img.shields.io/badge/React-TypeScript-blue) ![Vite](https://img.shields.io/badge/Vite-build-purple) ![Languages](https://img.shields.io/badge/UI-English%20%7C%20%D8%A7%D8%B1%D8%AF%D9%88-green)

> **"Local problems require local solutions."**
>
> **The problem:** A mother reaches her village pharmacy and the medicine is out of stock. Meanwhile, 10 km away, the same medicine is about to expire on another pharmacy's shelf. Patients go without, and pharmacists lose money to expired stock.
>
> **The solution:** a secure B2B network that connects isolated village pharmacies into one digital cooperative. A pharmacist searches nearby member stores, sends a transfer request, and the neighbour accepts. The requesting pharmacy's assistant collects the order.

**🔗 Live demo:** [Open the app in your browser](https://aalianosheen-stack.github.io/demos/Rural_Pharmacy_Network_App.html) (demo PIN: `1234`, fictional data only)

---

## Features
- **Search nearby stores** for a medicine and see distance and expiry
- **Transfer requests**: request → accept → ready for pickup → collected
- **Near-expiry marketplace**: move stock before it expires instead of throwing it away
- **Dashboard and impact page**: stockouts avoided, PKR saved from expiry
- **Map view** of member pharmacies
- **Invoices and insights** for each transfer
- **Bilingual UI**: English and Urdu
- **PIN lock screen**, plus a WhatsApp share link for pickup messages
- Guided **tour** for first-time users

## Run it locally
```
cd app_source
npm install
npm run dev
```

## Tech
React + TypeScript, Vite, Tailwind CSS. The business logic (`app_source/src/lib/logic.ts`) has unit tests (`logic.test.ts`).

## Project layout
| Path | What it is |
|---|---|
| `app_source/src/pages/` | Screens (Dashboard, Search, Requests, Exchange, Stock, Map, Impact, Invoices, Insights, Members, Settings, Lock) |
| `app_source/src/components/` | Reusable UI, request modal, guided tour |
| `app_source/src/lib/logic.ts` | Matching, expiry and transfer rules |
| `app_source/src/data/seed.ts` | Fictional demo pharmacies and stock |
| `app_source/src/i18n.ts` | English / Urdu text |

## Roadmap
- [x] Clickable prototype with full request flow and bilingual UI
- [x] 60-second pitch video
- [ ] Real accounts and a cloud database with role-based access
- [ ] DRAP-compliant transfer records
- [ ] Pilot with a cluster of 5–10 village pharmacies

## ⚠️ Disclaimer
Demonstration prototype with **fictional data only**.

---
Built by a hospital pharmacist who has managed a hospital drug warehouse and seen stockouts and expiry losses first-hand.
**Contact:** aalianosheen@gmail.com · [WhatsApp](https://wa.me/923460565005) · [Portfolio](https://aalianosheen-stack.github.io)
