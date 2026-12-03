# MoneyControl

A personal expense ledger and spending-control web app built with **Next.js (App Router)**, **Tailwind CSS**, and **Turso Cloud SQLite (`@libsql/client`)**.

## Features
- **Overview (`/`)**: Daily Safe-to-Spend limit, Net Balance, Monthly Income, Monthly Spent, Impulse Leaks, 1-Tap Quick Log presets, real-time overspend guardrails, and category spending chart.
- **Transaction Ledger (`/transactions`)**: Searchable, filterable record of every transaction (`UPI`, `Cash`, `Card`, `Bank`), impulse-only filter, and CSV export.
- **Budgets & Leaks (`/budgets`)**: Monthly budget cap, per-category limits with 12-segment progress meters, Top Spending Leaks detector, and No-Impulse Streak tracker.
- **Monthly Track Record & Reports (`/reports` & `/reports/[month]`)**: Date range filters, Income vs Expense trend chart, payment mode breakdown, and clickable month rows that open a full monthly transaction page.
- **Savings Goals (`/goals`)**: Create target goals and allocate savings with quick-add buttons.

## Tech Stack
- **Framework**: Next.js 16 (App Router, TypeScript)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/postcss`)
- **Database**: Turso Cloud SQLite (`@libsql/client`)
- **Charts & Icons**: Recharts, Lucide React

## Local Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Add your Turso credentials to `.env.local`:
   ```env
   TURSO_DATABASE_URL="libsql://your-db.turso.io"
   TURSO_AUTH_TOKEN="your-turso-auth-token"
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000`.
