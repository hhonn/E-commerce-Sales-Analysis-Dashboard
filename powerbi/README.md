# Power BI dashboard

`olist_dashboard.pbix` is the finished report: three pages (Overview, Delivery, Customers)
built on the two CSV files that `scripts/export_tables.py` writes to this folder.
The same report is also saved as a Power BI Project (`olist_dashboard.pbip` with the
`.Report` and `.SemanticModel` folders), so the model and every visual are plain text you can diff in git.

**[View the live dashboard](https://app.powerbi.com/view?r=eyJrIjoiMWE2OWVjMTMtYmYzOS00ZWEzLTljY2MtNGNiNjgwNDM0OGVkIiwidCI6ImZkMjA2NzE1LTc1MDktNGFlNS05Yjk2LTc2YmI5Nzg4NmE4NCIsImMiOjEwfQ%3D%3D)** (published to the web, no sign-in needed).

![Overview page](../outputs/charts/powerbi_overview.png)

![Delivery page](../outputs/charts/powerbi_delivery.png)

## Pages

| Page | What it shows |
|---|---|
| **Overview** | Revenue, orders, average order value, customers; revenue by month; top 10 categories by revenue |
| **Delivery** | Average delivery days, late %, average review, 1-2 star %; review and order count by delivery timing; table by customer state |
| **Customers** | Customers, repeat customer %, freight as % of revenue; customers by month; revenue by payment type; revenue change vs previous month |

Every page has Year, State and Category slicers.

## Model

| Table | Rows | What it is |
|---|---|---|
| `fact_orders` | 96,203 | one row per delivered order, Jan 2017 - Aug 2018 |
| `fact_items` | 109,872 | one row per item, with its product category |
| `Date` | 608 | calculated date table, marked as the date table |

Relationships: `Date[Date]` 1 → * `fact_orders[order_date]`, and `fact_orders[order_id]` 1 → * `fact_items[order_id]`
with cross filter set to **Both**, so a category slicer also filters the order measures.
(With a category selected, order measures count the whole order, including items from other categories.)

`model.tmdl` holds the whole model (tables, Power Query, measures, relationships) as one script.
`measures.dax` has the same measures for pasting one at a time.

## Open it on your machine

The CSV files are not committed (about 24 MB). Create them first:

```bash
python data/load_olist.py
python scripts/export_tables.py
```

The Power Query steps point to the CSV files with a full path. If your copy of the repo is somewhere else,
open **Transform data**, change the path in the `Source` step of both queries, then **Refresh**.

To rebuild the model from nothing: open a blank report, go to **TMDL view**, paste `model.tmdl`
(change the two file paths first), click **Apply**, then **Refresh**.

## Check your numbers

With no filters the cards match the SQL and the notebook:

| Measure | Value |
|---|---|
| Orders | 96,203 |
| Customers | 93,096 |
| Total Revenue | 13,179,778 BRL |
| Avg Order Value | 137.00 BRL |
| Late Orders % | 6.8% |
| Repeat Customer % | 3.0% |
