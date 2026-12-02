<p align="center">
  <img src="assets/readme/hero.svg" alt="SiteSphere — Role-Based Construction Management PWA" width="100%" />
</p>

<p align="center">
  <strong>Role-based construction site management PWA for Daily Progress Reports (DPR), material requests, PO approvals, labor, inventory, and finance.</strong>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Firebase-Backend-FFCA28?logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/github/last-commit/aswinkj2006/construction-pwa" alt="Last Commit" />
</p>

---

## Overview

**SiteSphere** (`construction-pwa`) digitizes day-to-day construction site operations across field and back-office teams. Built as an installable Progressive Web App with React 19, TypeScript, Zustand, and Firebase, it replaces fragmented paper logs and chat threads with structured Role-Based Access Control (RBAC) across **Site Engineer**, **Overseer**, **Finance**, **CEO**, **Admin**, and **Inventory** roles.

## Screenshots / Preview

<!-- TODO: add screenshots of the Dashboard, DPR submission, and PO approval views -->

## Features

- **Role-Based Access Control (`ProtectedRoute.tsx`)**: Enforces role-specific views and approvals for Site Engineer, Overseer, Finance, CEO, Admin, and Inventory.
- **Daily Progress Reports (`src/features/dpr/`)**: Log daily site work, labor attendance, and progress updates.
- **Requests & Purchase Orders (`src/features/requests/`, `poService.ts`)**: Submit material/machinery requests, review by Overseer, and forward high-value POs to Finance.
- **Inventory, Labor & Projects (`src/features/inventory/`, `labor/`, `projects/`)**: Track site resources, workforce, and multi-project allocations.
- **Finance & Bills (`src/features/finance/`)**: Review weekly vendor/labor bills and monitor site expenses.
- **Installable PWA**: Configured with `vite-plugin-pwa` and mobile-friendly Tailwind CSS layouts.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 7, Tailwind CSS 3 |
| State & Routing | Zustand, React Router 7 |
| Backend / Auth | Firebase (`src/lib/firebase.ts`) |
| PWA & UI | `vite-plugin-pwa`, Lucide React, `date-fns` |

## Getting Started

```bash
git clone https://github.com/aswinkj2006/construction-pwa.git
cd construction-pwa
npm install
npm run dev
```

> **Note:** Configure your Firebase project credentials in `src/lib/firebase.ts` (or move them to `VITE_FIREBASE_*` environment variables before production deployment).

### Build & Lint

```bash
npm run build
npm run lint
```

## Project Structure

```text
├── assets/readme/       # README hero SVG
├── src/
│   ├── components/      # Shared layout & UI components
│   ├── features/        # auth, dashboard, dpr, finance, inventory, labor, projects, requests, settings
│   ├── lib/             # Firebase config & service helpers (labor, PO, project, request)
│   ├── router/          # React Router & ProtectedRoute RBAC guard
│   ├── store/           # Zustand auth store
│   └── types/           # TypeScript interfaces
├── APP_PLAN.md          # Detailed role-based workflow specification
└── vite.config.ts       # Vite + PWA configuration
```

## License

This project is licensed under the [MIT License](LICENSE).

## Author

**Aswin K J** — [@aswinkj2006](https://github.com/aswinkj2006)
