-- Monthly cohorts: of the customers whose first order was in month X,
-- what share ordered again N months later?
WITH first_order AS (
    SELECT customer_unique_id, MIN(order_month) AS cohort_month
    FROM delivered_orders
    GROUP BY customer_unique_id
),
activity AS (
    SELECT DISTINCT
        f.cohort_month,
        d.customer_unique_id,
        DATE_DIFF('month', f.cohort_month, d.order_month) AS month_number
    FROM delivered_orders d
    JOIN first_order f USING (customer_unique_id)
),
cohort_size AS (
    SELECT cohort_month, COUNT(*) AS customers
    FROM first_order
    GROUP BY cohort_month
)
SELECT
    a.cohort_month,
    s.customers                                          AS cohort_customers,
    a.month_number,
    COUNT(*)                                             AS active_customers,
    ROUND(100.0 * COUNT(*) / s.customers, 2)             AS retention_pct
FROM activity a
JOIN cohort_size s USING (cohort_month)
GROUP BY a.cohort_month, s.customers, a.month_number
ORDER BY a.cohort_month, a.month_number;
