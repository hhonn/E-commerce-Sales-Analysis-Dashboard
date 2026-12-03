# Power BI dashboard

The `.pbix` file is built by hand in Power BI Desktop (Windows) from the two CSV files that
`scripts/export_tables.py` creates in this folder.

```bash
python data/load_olist.py
python scripts/export_tables.py
```

| File | Rows | What it is |
|---|---|---|
| `fact_orders.csv` | 96,203 | one row per delivered order, Jan 2017 - Aug 2018 |
| `fact_items.csv` | 109,872 | one row per item, with its product category |
| `measures.dax` | | date table and all DAX measures |

The CSV files are not committed (about 24 MB). Run the script to create them.

## Steps

1. **Get data > Text/CSV**, load `fact_orders.csv` and `fact_items.csv`.
   In Power Query check the types: `order_date` and `order_month` = Date, `revenue`, `freight`, `price` = Decimal.
2. **Modeling > New table**, paste the `Date` table from `measures.dax`.
   Then **Table tools > Mark as date table** and pick `Date[Date]`.
3. **Model view**, create the relationships:
   - `Date[Date]` 1 → * `fact_orders[order_date]`
   - `fact_orders[order_id]` 1 → * `fact_items[order_id]`
     (set cross filter direction to **Both** so a category slicer also filters order measures)
4. **Modeling > New measure**, add the measures from `measures.dax`.
5. Build three pages:

| Page | Visuals |
|---|---|
| **Overview** | Cards: Total Revenue, Orders, Avg Order Value, Customers · Line: Total Revenue by `Date[Month Start]` · Bar: Category Revenue by `fact_items[category]` (top 10) |
| **Delivery** | Column: Avg Review by `delivery_bucket` · Table: state, Orders, Avg Delivery Days, Freight % of Revenue, Avg Review · Cards: Late Orders %, Low Review % |
| **Customers** | Cards: Customers, Repeat Customer % · Bar: Total Revenue by `payment_type` |

6. Add slicers on every page: `Date[Month Start]` (between), `fact_orders[state]`, `fact_items[category]`.
7. Save as `powerbi/olist_dashboard.pbix`, then **Publish > Publish to web** and put the link in the main README.

## Check your numbers

With no filters the cards should show the same totals as the SQL and the notebook:

| Measure | Value |
|---|---|
| Orders | 96,203 |
| Customers | 93,096 |
| Total Revenue | 13,179,778 BRL |
| Avg Order Value | 137.00 BRL |
| Late Orders % | 6.8% |
