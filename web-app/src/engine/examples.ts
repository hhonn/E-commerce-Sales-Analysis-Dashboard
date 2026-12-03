// Example queries for the SQL editor. They only use the standard `orders` columns,
// so they work on the Olist data and on any mapped file that has the columns they need.

import type { Caps } from "../source";

export interface Example {
  title: string;
  needs: (keyof Caps)[];
  sql: string;
}

export const EXAMPLES: Example[] = [
  {
    title: "Monthly revenue and growth",
    needs: [],
    sql: `-- Revenue per month and the change from the month before
WITH monthly AS (
  SELECT
    DATE_TRUNC('month', order_date) AS month,
    COUNT(DISTINCT order_id)        AS orders,
    SUM(amount)                     AS revenue
  FROM orders
  GROUP BY 1
)
SELECT
  STRFTIME(month, '%Y-%m')          AS month,
  orders,
  ROUND(revenue, 2)                 AS revenue,
  ROUND(revenue / orders, 2)        AS avg_order,
  ROUND(100 * (revenue / LAG(revenue) OVER (ORDER BY month) - 1), 1) AS growth_pct
FROM monthly
ORDER BY month;`,
  },
  {
    title: "Revenue share by category",
    needs: ["category"],
    sql: `-- Which categories bring the most revenue?
SELECT
  category,
  COUNT(DISTINCT order_id)                                AS orders,
  ROUND(SUM(amount), 2)                                   AS revenue,
  ROUND(100 * SUM(amount) / SUM(SUM(amount)) OVER (), 2)  AS share_pct
FROM orders
WHERE category IS NOT NULL
GROUP BY category
ORDER BY revenue DESC
LIMIT 20;`,
  },
  {
    title: "Orders and average order by region",
    needs: ["region"],
    sql: `-- Where do orders come from, and how big are they?
SELECT
  region,
  COUNT(DISTINCT order_id)                          AS orders,
  ROUND(SUM(amount), 2)                             AS revenue,
  ROUND(SUM(amount) / COUNT(DISTINCT order_id), 2)  AS avg_order
FROM orders
WHERE region IS NOT NULL
GROUP BY region
ORDER BY revenue DESC;`,
  },
  {
    title: "Late delivery vs review score",
    needs: ["delivery", "review"],
    sql: `-- Does arriving after the promised date hurt reviews?
SELECT
  CASE
    WHEN delivered_date <= promised_date - 10 THEN '1. 10+ days early'
    WHEN delivered_date <  promised_date      THEN '2. 1-9 days early'
    WHEN delivered_date =  promised_date      THEN '3. On the day'
    WHEN delivered_date <= promised_date + 7  THEN '4. 1-7 days late'
    ELSE                                           '5. 8+ days late'
  END                                                      AS delivery,
  COUNT(*)                                                 AS orders,
  ROUND(AVG(review_score), 2)                              AS avg_review,
  ROUND(100 * AVG(CASE WHEN review_score <= 2 THEN 1 ELSE 0 END), 1) AS pct_1_or_2_stars
FROM orders
WHERE delivered_date IS NOT NULL
  AND promised_date IS NOT NULL
  AND review_score IS NOT NULL
GROUP BY 1
ORDER BY 1;`,
  },
  {
    title: "How many customers come back?",
    needs: ["customer"],
    sql: `-- Customers by number of orders
WITH per_customer AS (
  SELECT customer_id, COUNT(DISTINCT order_id) AS orders
  FROM orders
  WHERE customer_id IS NOT NULL
  GROUP BY customer_id
)
SELECT
  CASE WHEN orders >= 4 THEN '4+' ELSE orders::VARCHAR END  AS orders_per_customer,
  COUNT(*)                                                  AS customers,
  ROUND(100 * COUNT(*) / SUM(COUNT(*)) OVER (), 2)          AS share_pct
FROM per_customer
GROUP BY 1
ORDER BY 1;`,
  },
  {
    title: "Monthly cohort retention",
    needs: ["customer"],
    sql: `-- Of the customers who first ordered in month X, how many ordered again N months later?
WITH first_order AS (
  SELECT customer_id, MIN(DATE_TRUNC('month', order_date)) AS cohort
  FROM orders
  WHERE customer_id IS NOT NULL
  GROUP BY customer_id
),
activity AS (
  SELECT DISTINCT
    f.cohort,
    o.customer_id,
    DATE_DIFF('month', f.cohort, DATE_TRUNC('month', o.order_date)) AS month_number
  FROM orders o
  JOIN first_order f USING (customer_id)
)
SELECT
  STRFTIME(cohort, '%Y-%m')                                        AS cohort,
  COUNT(*) FILTER (WHERE month_number = 0)                         AS customers,
  ROUND(100 * COUNT(*) FILTER (WHERE month_number = 1) / COUNT(*) FILTER (WHERE month_number = 0), 2) AS m1_pct,
  ROUND(100 * COUNT(*) FILTER (WHERE month_number = 2) / COUNT(*) FILTER (WHERE month_number = 0), 2) AS m2_pct,
  ROUND(100 * COUNT(*) FILTER (WHERE month_number = 3) / COUNT(*) FILTER (WHERE month_number = 0), 2) AS m3_pct
FROM activity
GROUP BY cohort
ORDER BY cohort;`,
  },
  {
    title: "Payment methods",
    needs: ["payment"],
    sql: `-- Share of orders and revenue by payment method
SELECT
  payment,
  COUNT(DISTINCT order_id)                                AS orders,
  ROUND(100 * SUM(amount) / SUM(SUM(amount)) OVER (), 1)  AS revenue_share_pct,
  ROUND(AVG(amount), 2)                                   AS avg_amount
FROM orders
WHERE payment IS NOT NULL
GROUP BY payment
ORDER BY orders DESC;`,
  },
  {
    title: "Sales by day of the week",
    needs: [],
    sql: `-- Which weekday sells the most?
SELECT
  DAYNAME(order_date)          AS weekday,
  COUNT(DISTINCT order_id)     AS orders,
  ROUND(SUM(amount), 2)        AS revenue
FROM orders
GROUP BY weekday, ISODOW(order_date)
ORDER BY ISODOW(order_date);`,
  },
  {
    title: "Largest orders",
    needs: [],
    sql: `-- The 20 biggest orders
SELECT order_id, order_date, category, region, ROUND(amount, 2) AS amount
FROM orders
ORDER BY amount DESC
LIMIT 20;`,
  },
];
