"""Export the aggregated data the web app reads.

Usage:
    python scripts/export_web_data.py

Writes two files:

web-app/public/data/olist.json
    Aggregated data for the fast first view. The file holds one row per combination of
month, state, main category, delivery timing and main payment method, with additive
measures, so the browser can filter by any of them and still get exact totals.

web-app/public/data/olist_orders.csv.gz
    One row per order with the standard column names the app uses for any file
    (order_id, order_date, amount, category, region, customer_id, payment,
    delivered_date, promised_date, review_score). The SQL editor runs on this.
    Gzipped CSV because DuckDB-WASM reads it without downloading an extension.
    The 32-character Olist IDs are replaced with short numbers to keep the file small.

Main category = category of the most expensive item in the order.
Main payment = the payment method that covered the largest part of the order.
"""

import json
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "web-app" / "public" / "data" / "olist.json"
ORDERS_CSV = OUT.with_name("olist_orders.csv.gz")

BUCKETS = ["10+ days early", "1-9 days early", "On the estimated day", "1-7 days late", "8+ days late"]

CTES = """
WITH main_category AS (
    SELECT order_id, category
    FROM (
        SELECT oi.order_id, p.category,
               ROW_NUMBER() OVER (PARTITION BY oi.order_id ORDER BY oi.price DESC, oi.order_item_id) AS rn
        FROM order_items oi
        JOIN products_en p USING (product_id)
    )
    WHERE rn = 1
),
main_payment AS (
    SELECT order_id, payment_type
    FROM (
        SELECT order_id, payment_type,
               ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY payment_value DESC, payment_sequential) AS rn
        FROM payments
    )
    WHERE rn = 1
)
"""

SQL = CTES + """
SELECT
    STRFTIME(d.order_month, '%Y-%m')                     AS month,
    d.customer_state                                      AS state,
    c.category,
    CASE
        WHEN d.days_vs_estimate <= -10 THEN 0
        WHEN d.days_vs_estimate <   0  THEN 1
        WHEN d.days_vs_estimate =   0  THEN 2
        WHEN d.days_vs_estimate <=  7  THEN 3
        ELSE 4
    END                                                   AS bucket,
    COALESCE(p.payment_type, 'unknown')                   AS payment,
    COUNT(*)                                              AS orders,
    ROUND(SUM(t.revenue) * 100)::BIGINT                   AS revenue_cents,
    SUM(CASE WHEN d.days_vs_estimate > 0 THEN 1 ELSE 0 END) AS late,
    COALESCE(SUM(r.review_score), 0)                      AS review_sum,
    COUNT(r.review_score)                                 AS review_n,
    SUM(CASE WHEN r.review_score <= 2 THEN 1 ELSE 0 END)  AS low_review_n
FROM delivered_orders d
JOIN order_totals t USING (order_id)
JOIN main_category c USING (order_id)
LEFT JOIN main_payment p USING (order_id)
LEFT JOIN order_reviews r USING (order_id)
GROUP BY ALL
ORDER BY month, state, category, bucket, payment
"""


ORDERS_SQL = CTES + """
SELECT
    DENSE_RANK() OVER (ORDER BY d.order_purchase_timestamp, d.order_id) AS order_id,
    d.order_purchase_timestamp::DATE                 AS order_date,
    ROUND(t.revenue, 2)                               AS amount,
    c.category,
    d.customer_state                                  AS region,
    DENSE_RANK() OVER (ORDER BY d.customer_unique_id) AS customer_id,
    COALESCE(p.payment_type, 'unknown')               AS payment,
    d.order_delivered_customer_date::DATE             AS delivered_date,
    d.order_estimated_delivery_date::DATE             AS promised_date,
    r.review_score::INTEGER                           AS review_score
FROM delivered_orders d
JOIN order_totals t USING (order_id)
JOIN main_category c USING (order_id)
LEFT JOIN main_payment p USING (order_id)
LEFT JOIN order_reviews r USING (order_id)
ORDER BY order_date, order_id
"""


def main() -> None:
    con = duckdb.connect(str(ROOT / "data" / "olist.duckdb"), read_only=True)
    df = con.execute(SQL).fetchdf()

    dims = {}
    for col in ["month", "state", "category", "payment"]:
        values = sorted(df[col].unique().tolist())
        dims[col] = values
        df[col] = df[col].map({v: i for i, v in enumerate(values)})
    dims["bucket"] = BUCKETS

    columns = ["month", "state", "category", "bucket", "payment",
               "orders", "revenue_cents", "late", "review_sum", "review_n", "low_review_n"]
    payload = {
        "source": "Brazilian E-Commerce Public Dataset by Olist (Kaggle), delivered orders Jan 2017 - Aug 2018",
        "dims": dims,
        "columns": columns,
        "data": {c: df[c].astype(int).tolist() for c in columns},
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, separators=(",", ":")))
    print(f"{len(df):,} rows, {OUT.stat().st_size / 1e6:.2f} MB -> {OUT}")
    print(f"check: {df.orders.sum():,} orders, {df.revenue_cents.sum() / 100:,.2f} BRL")

    con.execute(f"COPY ({ORDERS_SQL}) TO '{ORDERS_CSV}' (HEADER, COMPRESSION gzip)")
    n, rev, c = con.execute(
        f"SELECT COUNT(*), SUM(amount), COUNT(DISTINCT customer_id) FROM read_csv('{ORDERS_CSV}')"
    ).fetchone()
    print(f"{n:,} orders, {rev:,.2f} BRL, {c:,} customers, {ORDERS_CSV.stat().st_size / 1e6:.2f} MB -> {ORDERS_CSV}")


if __name__ == "__main__":
    main()
