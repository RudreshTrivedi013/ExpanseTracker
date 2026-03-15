# 💸 Expanse Tracker — Angular 17

A full-featured, dark-mode expense tracker built with Angular 17 standalone components, signals, and Chart.js.

---

## ✨ Features

- **Dashboard** — Monthly stats (income, expenses, balance, budget %) + recent transactions + donut chart + budget bars
- **Transactions** — Full list with search, filter by category/type, sort, edit & delete
- **Analytics** — Bar chart (income vs expense per month), line chart (net savings trend), category breakdown
- **Budget Manager** — Set monthly spending limits per category, real-time progress tracking
- **Export CSV** — One-click export of all transactions
- **LocalStorage persistence** — Data survives page reloads

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm 9+

### Install & Run

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm start
# → Open http://localhost:4200
```

### Build for production
```bash
npm run build
# Output: dist/expanse-tracker/
```

---

## 🗂 Project Structure

```
src/
├── app/
│   ├── core/
│   │   ├── models/
│   │   │   ├── transaction.model.ts    # Interfaces & types
│   │   │   └── categories.const.ts     # Category definitions
│   │   └── services/
│   │       ├── expense.service.ts      # Main data service (signals)
│   │       └── toast.service.ts        # Notification service
│   │
│   ├── shared/
│   │   ├── components/
│   │   │   ├── sidebar.component.ts    # Navigation sidebar
│   │   │   ├── toast.component.ts      # Toast notifications
│   │   │   └── transaction-modal.component.ts
│   │   └── pipes/
│   │       └── inr.pipe.ts             # ₹ currency formatter
│   │
│   ├── features/
│   │   ├── dashboard/
│   │   │   └── dashboard.component.ts
│   │   ├── transactions/
│   │   │   └── transactions.component.ts
│   │   ├── analytics/
│   │   │   └── analytics.component.ts
│   │   └── budget/
│   │       └── budget.component.ts
│   │
│   ├── app.component.ts    # Root shell
│   ├── app.config.ts       # Application config
│   └── app.routes.ts       # Lazy-loaded routes
│
├── styles/
│   └── main.scss           # Global design system
└── index.html
```

---

## 🛠 Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| Angular | 17 | Framework (standalone components) |
| TypeScript | 5.2 | Language |
| RxJS | 7.8 | Reactivity |
| Angular Signals | 17 | State management |
| Chart.js | 4.4 | Data visualizations |
| SCSS | — | Styling |

---

## 🎨 Design System

- **Font Display**: Syne (headings)
- **Font Mono**: DM Mono (body/code)
- **Primary accent**: `#00e5c3` (teal)
- **Danger**: `#ff4f6d` (pink-red)
- **Warning**: `#f0a500` (amber)
- **Purple**: `#7c5cfc`

---

## 💡 Key Angular 17 Patterns Used

- **Standalone Components** — no NgModules
- **Signals** — `signal()`, `computed()`, `effect()` for reactive state
- **New Control Flow** — `@if`, `@for` template syntax
- **Lazy-loaded routes** — `loadComponent()` for code splitting
- **inject()** — functional dependency injection
