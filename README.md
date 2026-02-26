# SalesVista — E-commerce Analytics Platform

<div align="center">

**A professional-grade analytics platform for e-commerce sales data, built with React 18, Material-UI, and Recharts.**

[![React](https://img.shields.io/badge/React-18.2-61DAFB?logo=react&logoColor=white)](https://reactjs.org/)
[![Material-UI](https://img.shields.io/badge/MUI-5.14-007FFF?logo=mui&logoColor=white)](https://mui.com/)
[![Recharts](https://img.shields.io/badge/Recharts-2.10-8884d8)](https://recharts.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

</div>

---

## Overview

SalesVista is a full-stack data analytics solution that covers the complete data pipeline — from data generation with Python, Excel-based statistical analysis, Power BI dashboards, to a production-ready React web application with 20+ features.

The platform demonstrates proficiency in **frontend engineering**, **data visualization**, **statistical analysis**, and **modern UI/UX design patterns**.

## Key Features

### Interactive Dashboard
- Real-time KPI cards with animated counters (Revenue, Orders, Average Order Value)
- Multi-view Revenue Trend chart (Revenue / Orders / Combined toggle)
- Category Breakdown donut chart with custom tooltips
- Regional Performance horizontal bar chart
- Radar chart for multi-dimensional regional comparison
- Top Products ranking with visual progress indicators

### Advanced Analytics
- **Descriptive Statistics**: Mean, median, standard deviation with histogram distribution
- **Regression Analysis**: Live-computed linear regression with R², correlation coefficient, scatter plot with trend line
- **Moving Average**: 3-period MA with composed area/line chart
- All statistics computed dynamically from live data — no hardcoded values

### Customer Insights
- Customer segmentation (VIP / Regular / Occasional) based on purchase behavior
- Revenue vs. order frequency scatter analysis
- Regional customer distribution breakdown
- Top customer rankings with spend metrics

### Data Management
- Full CRUD operations (Create, Read, Update, Delete)
- Multi-dimensional search (Order ID, Customer, Product)
- Advanced filtering (Region, Category, Date Range)
- Bulk selection & batch delete operations
- CSV Import & Export with PapaParse
- MUI X DataGrid with server-style pagination & sorting

### User Experience
- Dark / Light mode with system preference detection
- Glass morphism UI with animated gradient backgrounds
- Responsive mobile-first design
- Notification system with auto-dismiss
- Professional 404 page
- Animated page transitions
- Loading states with branded spinner

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | React 18 (Hooks, Context API) |
| **UI Library** | Material-UI (MUI) v5 |
| **Charts** | Recharts 2.10 (Area, Bar, Pie, Line, Scatter, Radar, Composed) |
| **Data Grid** | MUI X DataGrid v6 |
| **Routing** | React Router DOM v6 |
| **CSV Processing** | PapaParse 5.4 |
| **Database** | Supabase (PostgreSQL) with local fallback |
| **State Management** | React Context API (Theme, Auth, Data) |
| **Styling** | MUI styled-components + CSS animations |
| **Data Generation** | Python, Pandas, Faker |
| **Deployment** | Netlify (CI/CD) |

## Architecture

```
src/
├── supabaseClient.js            # Supabase SDK initialization
├── services/
│   └── salesService.js          # CRUD operations (Supabase PostgreSQL)
├── contexts/
│   ├── ThemeContext.js          # Dark/Light mode + MUI theme
│   ├── AuthContext.js           # Authentication state
│   └── DataContext.js           # Sales data + Supabase sync + analytics
├── components/
│   └── Layout.js                # Sidebar navigation + notifications
├── pages/
│   ├── LoginPage.js             # Animated login with glass morphism
│   ├── DashboardPage.js         # KPI cards + 6 interactive charts
│   ├── DataManagementPage.js    # CRUD + search/filter + bulk ops
│   ├── AnalysisSummaryPage.js   # Statistics + regression + MA
│   ├── CustomerInsightsPage.js  # Customer segmentation & analysis
│   └── NotFoundPage.js          # Professional 404
├── App.js                       # Router + context providers
├── index.js                     # Entry point
└── index.css                    # Global styles + animations
```

**Design Patterns Used:**
- Provider Pattern (React Context for global state)
- Composition Pattern (Layout wrapping child routes via Outlet)
- Computed State (useMemo for derived analytics)
- Protected Routes (auth-gated navigation)
- Service Layer Pattern (database abstraction with graceful fallback)

## Getting Started

### Prerequisites
- Node.js 16+ ([Download](https://nodejs.org/))

### Quick Start

```bash
# Clone the repository
git clone https://github.com/yourusername/E-commerce-Sales-Analysis-Dashboard.git

# Navigate to web app
cd E-commerce-Sales-Analysis-Dashboard/web-app

# Install dependencies
npm install

# Start development server
npm start
```

Open [http://localhost:3000](http://localhost:3000) — Login with any username/password.

### Data Generation (Optional)

```bash
cd data
pip install -r requirements.txt
python generate_data.py
```

### Production Build

```bash
npm run build
```

## Complete Feature List (20+)

| # | Feature | Category |
|---|---------|----------|
| 1 | Interactive KPI Dashboard | Visualization |
| 2 | Revenue Trend Chart (multi-view) | Visualization |
| 3 | Category Breakdown Donut Chart | Visualization |
| 4 | Regional Performance Bar Chart | Visualization |
| 5 | Regional Radar Comparison | Visualization |
| 6 | Top Products Ranking | Visualization |
| 7 | Authentication System | Security |
| 8 | Role-based User Profiles | Security |
| 9 | Add New Sales Record | CRUD |
| 10 | Edit Inline Records | CRUD |
| 11 | Delete with Confirmation | CRUD |
| 12 | Bulk Select & Delete | CRUD |
| 13 | Multi-field Search | Data Ops |
| 14 | Advanced Filter (Region/Category/Date) | Data Ops |
| 15 | CSV Import | Data Ops |
| 16 | CSV Export | Data Ops |
| 17 | Descriptive Statistics & Histogram | Analytics |
| 18 | Linear Regression Analysis | Analytics |
| 19 | Moving Average Trend | Analytics |
| 20 | Customer Segmentation | Analytics |
| 21 | Customer Scatter Analysis | Analytics |
| 22 | Dark/Light Mode | UX |
| 23 | Notification System | UX |
| 24 | Responsive Mobile Layout | UX |
| 25 | Animated Page Transitions | UX |

## Guides

- [Data Generation Guide](guides/01_Data_Generation_Guide.md)
- [Excel Analysis Guide](guides/02_Excel_Analysis_Guide.md)
- [Power BI Dashboard Guide](guides/03_PowerBI_Dashboard_Guide.md)
- [Deployment Guide](guides/04_Deployment_Guide.md)