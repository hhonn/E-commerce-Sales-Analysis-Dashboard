-- How many customers come back, and how long until their second order?
WITH numbered AS (
    SELECT
        customer_unique_id,
        order_purchase_timestamp,
        ROW_NUMBER() OVER (PARTITION BY customer_unique_id ORDER BY order_purchase_timestamp) AS order_number
    FROM delivered_orders
),
second_orders AS (
    SELECT
        f.customer_unique_id,
        DATE_DIFF('day', f.order_purchase_timestamp, s.order_purchase_timestamp) AS days_to_second_order
    FROM numbered f
    JOIN numbered s
      ON s.customer_unique_id = f.customer_unique_id
     AND f.order_number = 1
     AND s.order_number = 2
)
SELECT
    (SELECT COUNT(DISTINCT customer_unique_id) FROM delivered_orders)       AS total_customers,
    COUNT(*)                                                                AS repeat_customers,
    ROUND(100.0 * COUNT(*) / (SELECT COUNT(DISTINCT customer_unique_id) FROM delivered_orders), 2) AS repeat_rate_pct,
    ROUND(100.0 * AVG(CASE WHEN days_to_second_order = 0 THEN 1 ELSE 0 END), 1) AS pct_second_order_same_day,
    MEDIAN(days_to_second_order)                                            AS median_days_to_second_order
FROM second_orders;
