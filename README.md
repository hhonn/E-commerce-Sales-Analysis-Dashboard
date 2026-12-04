# E-commerce Sales Analysis (Olist)

Analysis of about 96,000 real orders from Olist, a Brazilian online marketplace, using SQL, Python, Excel and Power BI.

**Live web app: [talad.netlify.app](https://talad.netlify.app)** · **[Power BI dashboard](https://app.powerbi.com/view?r=eyJrIjoiMWE2OWVjMTMtYmYzOS00ZWEzLTljY2MtNGNiNjgwNDM0OGVkIiwidCI6ImZkMjA2NzE1LTc1MDktNGFlNS05Yjk2LTc2YmI5Nzg4NmE4NCIsImMiOjEwfQ%3D%3D)**. Explore the results, open the SQL behind every chart, or load your own sales file.

The questions:

1. How did sales change over time?
2. Which categories and states bring the most revenue?
3. Does late delivery affect review scores?
4. Do customers come back?

**Data:** [Brazilian E-Commerce Public Dataset by Olist](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce) (Kaggle, CC BY-NC-SA 4.0).
**Scope:** delivered orders placed from January 2017 to August 2018. Revenue means the sum of item prices, without freight, in Brazilian real (BRL).

## Key findings

| | |
|---|---|
| Orders | 96,203 |
| Customers | 93,096 |
| Revenue | 13.18 million BRL |
| Average order value | 137 BRL |
| Average delivery time | 12.5 days |

**1. Late delivery is the main reason for bad reviews.**
Orders that arrived early averaged 4.2 to 4.3 stars. Orders 1 to 7 days late averaged 2.7, and orders 8+ days late averaged 1.7, with 79% of those customers giving 1 or 2 stars. Only about 7% of orders were late, but they produce a large share of the bad reviews.

![Review score by delivery timing](outputs/charts/04_delivery_vs_review.png)

**2. Almost nobody comes back.**
Only 3.0% of customers placed a second order. In every monthly cohort, less than 1% of new customers ordered again in any later month. About 30% of second orders were placed on the same day as the first, so real return visits are even rarer.

![Cohort retention](outputs/charts/06_cohort_retention.png)

**3. São Paulo carries the business.**
SP brings 38% of revenue and gets the fastest delivery (8.7 days on average). Customers in states such as PA, MA and CE wait 21 to 24 days, and freight there is 21 to 26% of what they pay for products, compared with 14% in SP.

![Delivery time by state](outputs/charts/03_delivery_by_state.png)

**4. Growth stopped in 2018.**
Revenue grew quickly through 2017 and peaked in November 2017 (Black Friday, +52% over October). January to August 2018 was 2.4 times the same months of 2017, but within 2018 monthly revenue stayed flat at about 0.83 to 0.98 million BRL.

![Monthly revenue](outputs/charts/01_monthly_revenue.png)

**5. Five categories make up 40% of revenue.**
Health & beauty, watches & gifts, bed/bath/table, sports & leisure and computer accessories. Watches & gifts earns nearly as much as health & beauty with fewer orders because its items cost more.

![Top categories](outputs/charts/02_top_categories.png)

## Power BI dashboard

**[View the live dashboard](https://app.powerbi.com/view?r=eyJrIjoiMWE2OWVjMTMtYmYzOS00ZWEzLTljY2MtNGNiNjgwNDM0OGVkIiwidCI6ImZkMjA2NzE1LTc1MDktNGFlNS05Yjk2LTc2YmI5Nzg4NmE4NCIsImMiOjEwfQ%3D%3D)** (no sign-in needed).

Three pages (Overview, Delivery, Customers) with Year, State and Category slicers. The file is `powerbi/olist_dashboard.pbix`; details in [powerbi/README.md](powerbi/README.md).

![Power BI overview page](outputs/charts/powerbi_overview.png)

**What the business could do:** give more realistic delivery estimates for far-away states, contact customers whose orders are running late before asking for a review, and test offers that bring first-time buyers back for a second order.

## What's in this repo

```
data/load_olist.py        loads the 9 Kaggle CSV files into a DuckDB database
sql/                      8 analysis queries (window functions, CTEs, cohorts, RFM)
notebooks/                olist_analysis.ipynb: runs the queries, charts and findings
outputs/charts/           charts used in this README
outputs/tables/           query results as CSV
excel/                    workbook with summary sheets built from SUMIFS / COUNTIFS / AVERAGEIFS
powerbi/                  Power BI report (.pbix and .pbip), model script and DAX measures
scripts/                  data exports for Excel, Power BI and the web app; build_excel.py
web-app/                  Talad: dashboard + SQL editor in the browser (React, TypeScript, d3, DuckDB-WASM)
supabase/                 table for anonymous usage events, and queries to read them
legacy/                   version 1 files that used generated data
```

### SQL queries

| File | Question |
|---|---|
| `01_monthly_revenue.sql` | Orders, revenue, average order value and month-over-month growth |
| `02_category_performance.sql` | Revenue share and review score by category |
| `03_state_performance.sql` | Revenue, delivery time, freight cost and reviews by state |
| `04_delivery_vs_review.sql` | Review score by how early or late the order arrived |
| `05_rfm_segments.sql` | Customer segments by recency, frequency and spend |
| `06_cohort_retention.sql` | Monthly cohorts and the share that ordered again |
| `07_payment_methods.sql` | Payment method share and use of installments |
| `08_repeat_purchase.sql` | Repeat rate and time to second order |

The queries are written for DuckDB and use standard SQL, so most of them also run on PostgreSQL with small changes to the date functions.

## How to run

1. Download the dataset from [Kaggle](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce) and put the 9 CSV files in `data/raw/`.
2. Install and run:

```bash
pip install -r requirements.txt
python data/load_olist.py          # builds data/olist.duckdb
jupyter notebook notebooks/olist_analysis.ipynb
```

3. Optional, to rebuild the Excel file, the Power BI data and the web app data:

```bash
python scripts/export_tables.py
python scripts/build_excel.py
python scripts/export_web_data.py
```

See [powerbi/README.md](powerbi/README.md) for how to open the Power BI report.

## Talad: the web app

`web-app/` is **Talad** (ตลาด, "market"), live at [talad.netlify.app](https://talad.netlify.app), a one-page dashboard where every chart is a SQL query you can open, edit and run, using DuckDB in the browser. It opens on this Olist analysis as sample data, and you can drop in your own sales file (CSV or Excel, Thai files included), say which column is the date, amount, category and so on, and get the same dashboard. The file never leaves the browser.

![Talad](web-app/screenshot.png)

```bash
cd web-app
npm install
npm run dev
```

See [web-app/README.md](web-app/README.md) for how files are mapped and how the data files are made.

## Tools

SQL (DuckDB, DuckDB-WASM), Python (pandas, matplotlib), Jupyter, Excel, Power BI (DAX), React + TypeScript + d3

## License

Code: MIT (see [LICENSE](LICENSE)). Data derived from the Olist dataset: CC BY-NC-SA 4.0, as published by Olist.
