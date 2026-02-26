# SalesVista Web Application

> React 18 analytics platform with interactive dashboards, statistical analysis, and customer insights.

## Quick Start

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000) — Login with any credentials.  
Use `admin` as username for Administrator role.

## Architecture

The application uses React Context API for state management with three providers:

```
ThemeModeProvider → AuthProvider → DataProvider
          ↓              ↓            ↓
    Dark/Light mode   Auth state   Sales CRUD + Analytics
```

### Context Providers

| Context | Purpose | Key Exports |
|---------|---------|-------------|
| **ThemeContext** | MUI theme with dark/light mode, localStorage persistence | `useThemeMode()`, `ThemeModeProvider` |
| **AuthContext** | Authentication state with role-based profiles | `useAuth()`, `login()`, `logout()` |
| **DataContext** | CRUD operations + computed analytics (useMemo) | `useData()`, `analytics`, `addSale()` |

### Computed Analytics (DataContext)

All analytics are **derived in real-time** from `salesData` via `useMemo`:

- Total Revenue / Orders / Average Order Value
- Median & Standard Deviation
- Revenue by Region & Category
- Monthly Trend aggregation
- Top Products & Customers ranking
- Daily data with 3-period Moving Average
- Customer Retention Rate

### Pages

| Route | Component | Features |
|-------|-----------|----------|
| `/login` | LoginPage | Animated glass morphism login, role assignment |
| `/dashboard` | DashboardPage | 4 KPI cards, 6 charts (Area, Pie, Bar, Radar, Line) |
| `/data-management` | DataManagementPage | DataGrid CRUD, search, filters, bulk ops, CSV I/O |
| `/analytics` | AnalysisSummaryPage | Histogram, regression (R², slope), moving average |
| `/customers` | CustomerInsightsPage | Segmentation, scatter analysis, regional breakdown |
| `*` | NotFoundPage | Professional 404 with navigation |

### Design System

- **Font**: Inter (300–900 weights)
- **Colors**: Indigo/Violet gradient palette
- **Effects**: Glass morphism, animated gradients, backdrop blur
- **Responsive**: Mobile-first with collapsible sidebar
- **Dark Mode**: Full theme support with smooth transitions

## Scripts

| Command | Purpose |
|---------|---------|
| `npm start` | Dev server on port 3000 |
| `npm run build` | Production build to `build/` |
| `npm test` | Run test suite |

## File Structure

```
src/
├── contexts/
│   ├── ThemeContext.js          # Theme provider + dark mode
│   ├── AuthContext.js           # Auth state management
│   └── DataContext.js           # Data CRUD + analytics engine
├── components/
│   └── Layout.js                # Sidebar + AppBar + notifications
├── pages/
│   ├── LoginPage.js             # Animated login
│   ├── DashboardPage.js         # KPI + 6 charts
│   ├── DataManagementPage.js    # Full CRUD + CSV
│   ├── AnalysisSummaryPage.js   # Statistics + regression
│   ├── CustomerInsightsPage.js  # Customer analytics
│   └── NotFoundPage.js          # 404 page
├── App.js                       # Router + providers
├── index.js                     # Entry point
└── index.css                    # Global styles + animations
```

## Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| react | ^18.2.0 | UI framework |
| @mui/material | ^5.14.20 | Component library |
| @mui/x-data-grid | ^6.18.3 | Data table |
| recharts | ^2.10.3 | Chart library |
| react-router-dom | ^6.20.1 | Client routing |
| papaparse | ^5.4.1 | CSV parsing |

## Deployment

Production build serves from `build/` directory. Configured for Netlify with SPA redirects.

```bash
npm run build
# Deploy build/ to any static host
```

See [Deployment Guide](../guides/04_Deployment_Guide.md) for details.
