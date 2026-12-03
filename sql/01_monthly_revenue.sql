-- Monthly orders, revenue and average order value, with month-over-month growth.
-- Revenue = sum of item prices (freight not included).
WITH monthly AS (
    SELECT
        d.order_month,
        COUNT(*)                     AS orders,
        COUNT(DISTINCT d.customer_unique_id) AS customers,
        ROUND(SUM(t.revenue), 2)     AS revenue,
        ROUND(AVG(t.revenue), 2)     AS avg_order_value
    FROM delivered_orders d
    JOIN order_totals t USING (order_id)
    GROUP BY d.order_month
)
SELECT
    order_month,
    orders,
    customers,
    revenue,
    avg_order_value,
    ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY order_month))
          / LAG(revenue) OVER (ORDER BY order_month), 1) AS revenue_growth_pct
FROM monthly
ORDER BY order_month;
