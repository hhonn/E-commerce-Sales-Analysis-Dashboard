-- Customers, revenue, delivery time and freight cost by customer state.
SELECT
    d.customer_state                                   AS state,
    COUNT(*)                                           AS orders,
    COUNT(DISTINCT d.customer_unique_id)               AS customers,
    ROUND(SUM(t.revenue), 2)                           AS revenue,
    ROUND(100.0 * SUM(t.revenue) / SUM(SUM(t.revenue)) OVER (), 2) AS revenue_share_pct,
    ROUND(AVG(d.delivery_days), 1)                     AS avg_delivery_days,
    ROUND(100.0 * SUM(t.freight) / SUM(t.revenue), 1)  AS freight_pct_of_revenue,
    ROUND(AVG(r.review_score), 2)                      AS avg_review
FROM delivered_orders d
JOIN order_totals t USING (order_id)
LEFT JOIN order_reviews r USING (order_id)
GROUP BY d.customer_state
ORDER BY revenue DESC;
