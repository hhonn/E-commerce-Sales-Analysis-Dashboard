-- RFM segmentation per customer (customer_unique_id = the real person).
-- Recency is measured from the day after the last order in the data.
-- Because about 97% of customers buy only once, frequency is used as
-- "1 order" vs "2+ orders" instead of a quintile score.
WITH customer_stats AS (
    SELECT
        d.customer_unique_id,
        MAX(d.order_purchase_timestamp)::DATE  AS last_order,
        COUNT(*)                               AS frequency,
        SUM(t.revenue)                         AS monetary
    FROM delivered_orders d
    JOIN order_totals t USING (order_id)
    GROUP BY d.customer_unique_id
),
scored AS (
    SELECT
        *,
        DATE_DIFF('day', last_order, (SELECT MAX(last_order) + 1 FROM customer_stats)) AS recency_days,
        NTILE(4) OVER (ORDER BY last_order, customer_unique_id) AS r_score,  -- 4 = most recent
        NTILE(4) OVER (ORDER BY monetary, customer_unique_id)   AS m_score   -- 4 = highest spend
    FROM customer_stats
),
segmented AS (
    SELECT
        *,
        CASE
            WHEN frequency >= 2 AND r_score >= 3              THEN 'Loyal (repeat, recent)'
            WHEN frequency >= 2                               THEN 'Repeat, lapsed'
            WHEN r_score >= 3 AND m_score >= 3                THEN 'New high spender'
            WHEN r_score >= 3                                 THEN 'New low spender'
            WHEN m_score >= 3                                 THEN 'Lost high spender'
            ELSE                                                   'Lost low spender'
        END AS segment
    FROM scored
)
SELECT
    segment,
    COUNT(*)                                              AS customers,
    ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1)    AS customer_share_pct,
    ROUND(AVG(recency_days), 0)                           AS avg_recency_days,
    ROUND(AVG(frequency), 2)                              AS avg_orders,
    ROUND(AVG(monetary), 2)                               AS avg_spend,
    ROUND(100.0 * SUM(monetary) / SUM(SUM(monetary)) OVER (), 1) AS revenue_share_pct
FROM segmented
GROUP BY segment
ORDER BY revenue_share_pct DESC;
