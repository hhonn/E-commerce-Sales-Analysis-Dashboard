# SalesVista — Architecture Documentation

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                     SALESVISTA PLATFORM                              │
│            E-commerce Sales Analytics Solution                      │
└─────────────────────────────────────────────────────────────────────┘

  ┌──────────────┐     ┌──────────────┐     ┌──────────────────────┐
  │  Data Layer  │     │  Analysis    │     │  Presentation Layer  │
  │  (Python)    │────▶│  Layer       │────▶│  (React 18)          │
  └──────────────┘     └──────────────┘     └──────────────────────┘
        │                    │                        │
        ▼                    ▼                        ▼
  ┌──────────────┐     ┌──────────────┐     ┌──────────────────────┐
  │ Faker        │     │ Excel Stats  │     │ Material-UI v5       │
  │ Pandas       │     │ Power BI     │     │ Recharts 2.10        │
  │ NumPy        │     │ Regression   │     │ Context API          │
  │ 1,000 records│     │ Moving Avg   │     │ React Router v6      │
  └──────────────┘     └──────────────┘     └──────────────────────┘
                                                     │
                                                     ▼
                                            ┌──────────────────────┐
                                            │  Deployment          │
                                            │  Netlify (CI/CD)     │
                                            │  SPA Redirects       │
                                            └──────────────────────┘
```

## React Application Architecture

### State Management — Context Provider Tree

```
<ThemeModeProvider>            ← Dark/Light mode + MUI theme
  <AuthProvider>               ← Authentication state + user profile
    <AppContent>               ← ThemeProvider(MUI) + CssBaseline
      <Router>
        <Routes>
          /login → LoginPage   (PublicRoute guard)
          / → <DataProvider>   ← Sales data + computed analytics
                <Layout>       ← Sidebar + AppBar + Notifications
                  <Outlet>     ← Child page routes
                    /dashboard    → DashboardPage
                    /data-mgmt    → DataManagementPage
                    /analytics    → AnalysisSummaryPage
                    /customers    → CustomerInsightsPage
                  </Outlet>
                </Layout>
              </DataProvider>
          * → NotFoundPage
        </Routes>
      </Router>
    </AppContent>
  </AuthProvider>
</ThemeModeProvider>
```

### Data Flow

```
salesData (state)
    │
    ├── useMemo → analytics
    │   ├── totalRevenue
    │   ├── totalOrders
    │   ├── avgOrderValue
    │   ├── median
    │   ├── stdDev
    │   ├── byRegion[]        → Regional charts
    │   ├── byCategory[]      → Category charts
    │   ├── monthlyTrend[]    → Trend charts
    │   ├── topProducts[]     → Rankings
    │   ├── topCustomers[]    → Customer analysis
    │   ├── dailyWithMA[]     → Moving average
    │   └── customerRetentionRate
    │
    ├── addSale(sale)          → Create
    ├── editSale(id, updated)  → Update
    ├── deleteSale(id)         → Delete
    ├── bulkDelete(ids[])      → Batch delete
    └── importData(records[])  → CSV import
```

## Component Architecture

### Layout Component
```
┌─────────────────────────────────────────────────┐
│  AppBar (glass morphism + backdrop-filter)       │
│  ┌─────────┐  ┌──────────┐  ┌─────┐  ┌──────┐ │
│  │ Menu ☰  │  │ Page Title│  │ 🔔 │  │ Dark │ │
│  └─────────┘  └──────────┘  └─────┘  └──────┘ │
├──────────┬──────────────────────────────────────┤
│ Sidebar  │  Main Content                        │
│ 260px    │                                      │
│          │  <Outlet />                          │
│ ┌──────┐ │  (DashboardPage / DataMgmt /         │
│ │ Logo │ │   Analytics / CustomerInsights)       │
│ └──────┘ │                                      │
│ ┌──────┐ │                                      │
│ │ User │ │                                      │
│ │ Card │ │                                      │
│ └──────┘ │                                      │
│ ┌──────┐ │                                      │
│ │ Nav  │ │                                      │
│ │ Menu │ │                                      │
│ └──────┘ │                                      │
│ ┌──────┐ │                                      │
│ │Logout│ │                                      │
│ └──────┘ │                                      │
├──────────┴──────────────────────────────────────┤
│  Notification Stack (bottom-right)              │
└─────────────────────────────────────────────────┘
```

### Dashboard Page Composition
```
┌──────────────────────────────────────────────┐
│  Welcome Header + Date                        │
├──────┬──────┬──────┬──────┬──────────────────┤
│ KPI  │ KPI  │ KPI  │ KPI  │                  │
│ Rev  │ Ord  │ Avg  │ Items│                  │
├──────┴──────┴──────┴──────┘                  │
│                                              │
│  Revenue Trend (AreaChart)                   │
│  [Revenue] [Orders] [Combined] toggle        │
│                                              │
├──────────────────────┬───────────────────────┤
│ Category Breakdown   │ Regional Performance  │
│ (Donut PieChart)     │ (Horizontal BarChart) │
├──────────────────────┼───────────────────────┤
│ Top Products         │ Regional Radar        │
│ (Ranked List)        │ (RadarChart)          │
├──────────────────────┴───────────────────────┤
│ Quick Statistics Grid                         │
│ 6 metric cards                               │
└──────────────────────────────────────────────┘
```

### Analytics Page
```
┌──────────────────────────────────────────────┐
│ Descriptive Statistics                        │
│ ┌──────────────────┐  ┌────────────────────┐ │
│ │ Stats Cards      │  │ Histogram          │ │
│ │ Mean/Median/Std  │  │ (BarChart)         │ │
│ └──────────────────┘  └────────────────────┘ │
├──────────────────────────────────────────────┤
│ Regression Analysis                          │
│ ┌──────────────────┐  ┌────────────────────┐ │
│ │ R², Slope,       │  │ ScatterChart +     │ │
│ │ Intercept, Corr  │  │ Regression Line    │ │
│ └──────────────────┘  └────────────────────┘ │
├──────────────────────────────────────────────┤
│ Moving Average                               │
│ ┌──────────────────────────────────────────┐ │
│ │ ComposedChart (Line + Area)              │ │
│ └──────────────────────────────────────────┘ │
└──────────────────────────────────────────────┘
```

## Design Patterns

| Pattern | Usage |
|---------|-------|
| **Provider Pattern** | ThemeContext, AuthContext, DataContext wrap app tree |
| **Composition** | Layout uses `<Outlet>` for child route rendering |
| **Computed State** | `useMemo` derives analytics from salesData on change |
| **Protected Routes** | `ProtectedRoute` HOC checks auth before rendering |
| **Public Routes** | `PublicRoute` redirects authenticated users to dashboard |
| **Controlled Components** | All form inputs managed via useState |
| **Custom Hooks** | `useThemeMode()`, `useAuth()`, `useData()` |

## Theming System

```javascript
// ThemeContext provides:
{
  mode: 'light' | 'dark',        // Current mode
  toggleColorMode: () => void,   // Toggle function
  theme: MUITheme,               // Configured MUI theme
}

// Theme customizations:
// - Custom palette (indigo/violet)
// - Rounded borders (borderRadius: 12-16px)
// - Glass morphism cards (backdrop-filter)
// - Gradient buttons
// - Custom scrollbars
// - Transition animations
```

## Data Schema

### Sales Record
```typescript
interface SaleRecord {
  id: number;
  orderDate: string;       // YYYY-MM-DD
  region: string;          // North | South | East | West | Central
  category: string;        // Electronics | Clothing | Food | Home & Garden | Sports
  productName: string;
  customerName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;      // quantity × unitPrice
}
```

### Analytics Object (computed)
```typescript
interface Analytics {
  totalRevenue: number;
  totalOrders: number;
  avgOrderValue: number;
  median: number;
  stdDev: number;
  byRegion: { name, revenue, orders, avg }[];
  byCategory: { name, value, orders }[];
  monthlyTrend: { month, revenue, orders, avg }[];
  topProducts: { name, revenue, orders }[];
  topCustomers: { name, totalSpent, orders, avgOrder }[];
  dailyWithMA: { date, revenue, ma }[];
  customerRetentionRate: number;
}
```

## File Structure

```
web-app/src/
├── contexts/
│   ├── ThemeContext.js       # 90 LOC  — Theme provider
│   ├── AuthContext.js        # 55 LOC  — Auth provider
│   └── DataContext.js        # 250 LOC — Data + analytics engine
├── components/
│   └── Layout.js             # 350 LOC — Navigation shell
├── pages/
│   ├── LoginPage.js          # 280 LOC — Animated login
│   ├── DashboardPage.js      # 500 LOC — 6 charts + KPIs
│   ├── DataManagementPage.js # 550 LOC — CRUD + filters
│   ├── AnalysisSummaryPage.js# 450 LOC — Statistics
│   ├── CustomerInsightsPage.js# 400 LOC — Segmentation
│   └── NotFoundPage.js       # 60 LOC  — 404
├── App.js                    # 100 LOC — Router + providers
├── index.js                  # 10 LOC  — Entry
└── index.css                 # 250 LOC — Global styles
```

## Performance Considerations

- **useMemo** for all computed analytics (prevents recalculation on re-render)
- **React.memo** implicit via functional components
- **Lazy theme** switching via CSS transitions (no full re-render)
- **localStorage** for theme/auth persistence (avoids flash)
- **DataGrid** virtualization for large datasets
- **Inter font** preconnect for faster loading
- **Critical CSS** inlined in index.html (prevents FOUC)

## Deployment Configuration

### Netlify (`netlify.toml`)
```toml
[build]
  base = "web-app"
  command = "npm run build"
  publish = "build"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

SPA redirect ensures client-side routing works on all paths.
