-- Revenue, orders and review score by product category.
-- An order can contain items from several categories, so revenue is counted per item.
WITH items AS (
    SELECT
        p.category,
        oi.order_id,
        oi.price,
        r.review_score
    FROM order_items oi
    JOIN delivered_orders d USING (order_id)
    JOIN products_en p USING (product_id)
    LEFT JOIN order_reviews r USING (order_id)
)
SELECT
    category,
    COUNT(DISTINCT order_id)                         AS orders,
    ROUND(SUM(price), 2)                             AS revenue,
    ROUND(100.0 * SUM(price) / SUM(SUM(price)) OVER (), 2) AS revenue_share_pct,
    ROUND(AVG(price), 2)                             AS avg_item_price,
    ROUND(AVG(review_score), 2)                      AS avg_review
FROM items
GROUP BY category
ORDER BY revenue DESC;
