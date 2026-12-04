# Talad

Talad (ตลาด, "market" in Thai) turns a sales file into a one-page dashboard where every chart is a SQL query you can open, edit and run. It opens on the Olist analysis as sample data and works on your own CSV or Excel file, including Thai files (TIS-620 encoding, Buddhist-era years). Built with Vite, React, TypeScript, d3 and DuckDB-WASM.

Live: **[talad.netlify.app](https://talad.netlify.app)**

## What it does

- **Dashboard.** Five metrics at the top switch the chart and every list below. Clicking a category, state, delivery bar or payment method filters the whole page. Filters for the Olist view are kept in the URL.
- **Show SQL.** Each panel shows the exact query behind it. "Open in SQL editor" runs it in the SQL tab, where you can change it.
- **SQL tab.** DuckDB runs in the browser. Example queries cover monthly growth, category share, late delivery vs. reviews, repeat customers and cohort retention. Results show as a table, bar chart or line chart and can be downloaded as CSV.
- **Use your own file.** Drop a `.csv` or `.xlsx` file and say which column is the date, amount, category and so on. The app builds the same dashboard from it. Nothing is uploaded: the file is read inside the browser tab.

## Usage data

The page can count which features are used, to see what people actually do with it. Events go to a
Supabase table that the page can only add rows to (`supabase/setup.sql`), and nothing is sent unless
`VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY` are set or when the browser sends Do Not Track.

| Sent | Never sent |
|---|---|
| tab, metric and filter *type* used; which panel's SQL was opened; example query titles; whether a query ran, how long it took and a row-count range; for a file: extension, row-count range, number of columns, encoding, which standard fields were mapped | file contents, column names, filter values, SQL text, IP-based or personal data, anything stored in the browser |

`supabase/usage_queries.sql` has queries to read the data in the Supabase SQL editor.

## How a file becomes a dashboard

Every source is turned into one table, `orders`, with fixed columns:

| Column | Needed | Notes |
|---|---|---|
| `order_date` | yes | Text dates are read with the format that fits most rows (DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD…). Thai Buddhist years (2567) become 2024. |
| `amount` | yes | Text like `฿1,250.50` or `1,250 THB` is cleaned to a number. |
| `order_id` | | Rows with the same ID count as one order. Without it, every row is an order. |
| `category`, `region`, `payment` | | Each one adds a panel. Brazilian state codes get the tile map, anything else a ranked list. |
| `customer_id` | | Used by the repeat-customer and cohort queries. |
| `delivered_date`, `promised_date`, `review_score` | | Add the late-delivery metric and the delivery vs. review chart. |

Because the panels only use these columns, the same SQL (`src/engine/sqlgen.ts`) runs on Olist and on any file. CSV files that are not UTF-8 are read as Thai Windows-874 (TIS-620), which is what older Excel versions save.

## Data files

`public/data/` is created by `scripts/export_web_data.py`:

| File | Used for |
|---|---|
| `olist.json` | the first Olist view, pre-aggregated so it loads instantly |
| `olist_orders.csv.gz` | the Olist `orders` table for the SQL tab (one row per order, IDs shortened) |
| `sample_sales.csv` | 2,000 Olist orders in a shop-export style layout, to try the file upload |

Main category = category of the most expensive item in the order. Main payment = the method that paid for most of the order.

## Run

```bash
cd web-app
npm install
npm run dev       # http://localhost:5173
npm run build     # output in dist/
```

Node 18 or newer. Netlify settings are in `netlify.toml` at the repo root. DuckDB-WASM (1.30.0, about 7 MB compressed) only downloads when someone opens the SQL tab or loads a file, so the first view stays light. With `VITE_DUCKDB_CDN=1` (set in `netlify.toml`) the engine comes from jsDelivr, and the copy in `dist/` is only used if the CDN cannot be reached.

For hosts with a per-file size limit, `VITE_SMALL_FILES=1 npm run build -- --base ./` builds a version that ships only the 33.5 MB "eh" engine (every current browser supports it). Copy `node_modules/@duckdb/duckdb-wasm/dist/duckdb-eh.wasm` to `dist/duckdb/` and an unzipped `olist_orders.csv` to `dist/data/`. Cloudflare Pages (25 MB limit) cannot host the engine file either way.
