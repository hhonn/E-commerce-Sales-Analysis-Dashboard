"""Load the Olist CSV files into a local DuckDB database.

Usage:
    python data/load_olist.py

Expects the 9 CSV files from Kaggle (olistbr/brazilian-ecommerce) in data/raw/.
Creates data/olist.duckdb with one table per CSV plus a few cleaned views.
"""

from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parent
RAW = ROOT / "raw"
DB_PATH = ROOT / "olist.duckdb"

TABLES = {
    "customers": "olist_customers_dataset.csv",
    "geolocation": "olist_geolocation_dataset.csv",
    "order_items": "olist_order_items_dataset.csv",
    "payments": "olist_order_payments_dataset.csv",
    "reviews": "olist_order_reviews_dataset.csv",
    "orders": "olist_orders_dataset.csv",
    "products": "olist_products_dataset.csv",
    "sellers": "olist_sellers_dataset.csv",
    "category_translation": "product_category_name_translation.csv",
}

VIEWS = """
-- Orders that reached the customer, inside the full months of data (Jan 2017 - Aug 2018).
-- 2016 has only a few hundred orders and Sep-Oct 2018 is cut off, so both are left out.
CREATE OR REPLACE VIEW delivered_orders AS
SELECT
    o.order_id,
    o.customer_id,
    c.customer_unique_id,
    c.customer_state,
    o.order_purchase_timestamp,
    DATE_TRUNC('month', o.order_purchase_timestamp)::DATE AS order_month,
    o.order_delivered_customer_date,
    o.order_estimated_delivery_date,
    DATE_DIFF('day', o.order_purchase_timestamp, o.order_delivered_customer_date) AS delivery_days,
    DATE_DIFF('day', o.order_estimated_delivery_date::DATE, o.order_delivered_customer_date::DATE) AS days_vs_estimate
FROM orders o
JOIN customers c USING (customer_id)
WHERE o.order_status = 'delivered'
  AND o.order_delivered_customer_date IS NOT NULL
  AND o.order_purchase_timestamp >= DATE '2017-01-01'
  AND o.order_purchase_timestamp <  DATE '2018-09-01';

-- One row per order: product revenue (sum of item prices) and freight.
CREATE OR REPLACE VIEW order_totals AS
SELECT
    order_id,
    COUNT(*)           AS items,
    SUM(price)         AS revenue,
    SUM(freight_value) AS freight
FROM order_items
GROUP BY order_id;

-- Some orders have more than one review; keep the latest one.
CREATE OR REPLACE VIEW order_reviews AS
SELECT order_id, review_score
FROM (
    SELECT
        order_id,
        review_score,
        ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY review_answer_timestamp DESC) AS rn
    FROM reviews
)
WHERE rn = 1;

-- Products with English category names.
CREATE OR REPLACE VIEW products_en AS
SELECT
    p.product_id,
    COALESCE(t.product_category_name_english, p.product_category_name, 'unknown') AS category
FROM products p
LEFT JOIN category_translation t USING (product_category_name);
"""


def main() -> None:
    missing = [f for f in TABLES.values() if not (RAW / f).exists()]
    if missing:
        raise SystemExit(f"Missing files in {RAW}: {missing}")

    con = duckdb.connect(str(DB_PATH))
    for table, filename in TABLES.items():
        con.execute(
            f"CREATE OR REPLACE TABLE {table} AS "
            f"SELECT * FROM read_csv_auto(?, header = true)",
            [str(RAW / filename)],
        )
        rows = con.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
        print(f"{table:<22}{rows:>10,} rows")

    con.execute(VIEWS)
    rows = con.execute("SELECT COUNT(*) FROM delivered_orders").fetchone()[0]
    print(f"\ndelivered_orders view: {rows:,} orders (Jan 2017 - Aug 2018)")
    con.close()
    print(f"Saved {DB_PATH}")


if __name__ == "__main__":
    main()
