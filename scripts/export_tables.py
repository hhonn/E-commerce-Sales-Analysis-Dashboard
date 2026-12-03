"""Export flat tables from data/olist.duckdb for Excel and Power BI.

Usage:
    python scripts/export_tables.py

Writes:
    powerbi/fact_orders.csv  one row per delivered order (Jan 2017 - Aug 2018)
    powerbi/fact_items.csv   one row per item in those orders, with category
"""

from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "powerbi"

ORDERS_SQL = """
WITH main_payment AS (
    -- the payment method that covered the largest part of each order
    SELECT order_id, payment_type
    FROM (
        SELECT order_id, payment_type,
               ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY payment_value DESC) AS rn
        FROM payments
    )
    WHERE rn = 1
)
SELECT
    d.order_id,
    d.customer_unique_id,
    d.order_purchase_timestamp::DATE AS order_date,
    d.order_month,
    d.customer_state                 AS state,
    t.items,
    ROUND(t.revenue, 2)              AS revenue,
    ROUND(t.freight, 2)              AS freight,
    d.delivery_days,
    d.days_vs_estimate,
    CASE
        WHEN d.days_vs_estimate <= -10 THEN '1. 10+ days early'
        WHEN d.days_vs_estimate <   0  THEN '2. 1-9 days early'
        WHEN d.days_vs_estimate =   0  THEN '3. On the estimated day'
        WHEN d.days_vs_estimate <=  7  THEN '4. 1-7 days late'
        ELSE                                '5. 8+ days late'
    END                              AS delivery_bucket,
    r.review_score,
    p.payment_type
FROM delivered_orders d
JOIN order_totals t USING (order_id)
LEFT JOIN order_reviews r USING (order_id)
LEFT JOIN main_payment p USING (order_id)
ORDER BY d.order_purchase_timestamp
"""

ITEMS_SQL = """
SELECT
    oi.order_id,
    oi.order_item_id,
    oi.product_id,
    p.category,
    ROUND(oi.price, 2)         AS price,
    ROUND(oi.freight_value, 2) AS freight
FROM order_items oi
JOIN delivered_orders d USING (order_id)
JOIN products_en p USING (product_id)
ORDER BY oi.order_id, oi.order_item_id
"""


def main() -> None:
    OUT.mkdir(exist_ok=True)
    con = duckdb.connect(str(ROOT / "data" / "olist.duckdb"), read_only=True)
    for name, sql in [("fact_orders", ORDERS_SQL), ("fact_items", ITEMS_SQL)]:
        df = con.execute(sql).fetchdf()
        df.to_csv(OUT / f"{name}.csv", index=False)
        print(f"{name}.csv: {len(df):,} rows")


if __name__ == "__main__":
    main()
