-- Payment methods: share of orders and value, and how often customers pay in installments.
-- An order can be paid with more than one method, so shares are based on payment rows.
SELECT
    p.payment_type,
    COUNT(DISTINCT p.order_id)                                   AS orders,
    ROUND(SUM(p.payment_value), 2)                               AS payment_value,
    ROUND(100.0 * SUM(p.payment_value) / SUM(SUM(p.payment_value)) OVER (), 1) AS value_share_pct,
    ROUND(AVG(p.payment_value), 2)                               AS avg_payment,
    ROUND(AVG(p.payment_installments), 2)                        AS avg_installments,
    ROUND(100.0 * AVG(CASE WHEN p.payment_installments > 1 THEN 1 ELSE 0 END), 1) AS pct_in_installments
FROM payments p
JOIN delivered_orders d USING (order_id)
GROUP BY p.payment_type
ORDER BY payment_value DESC;
