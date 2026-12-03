-- Does late delivery hurt review scores?
-- days_vs_estimate < 0 means the order arrived before the estimated date.
WITH bucketed AS (
    SELECT
        CASE
            WHEN d.days_vs_estimate <= -10 THEN '1. 10+ days early'
            WHEN d.days_vs_estimate <   0  THEN '2. 1-9 days early'
            WHEN d.days_vs_estimate =   0  THEN '3. On the estimated day'
            WHEN d.days_vs_estimate <=  7  THEN '4. 1-7 days late'
            ELSE                                '5. 8+ days late'
        END AS delivery_bucket,
        r.review_score
    FROM delivered_orders d
    JOIN order_reviews r USING (order_id)
)
SELECT
    delivery_bucket,
    COUNT(*)                                                  AS orders,
    ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1)        AS share_of_orders_pct,
    ROUND(AVG(review_score), 2)                               AS avg_review,
    ROUND(100.0 * AVG(CASE WHEN review_score <= 2 THEN 1 ELSE 0 END), 1) AS pct_1_or_2_stars
FROM bucketed
GROUP BY delivery_bucket
ORDER BY delivery_bucket;
