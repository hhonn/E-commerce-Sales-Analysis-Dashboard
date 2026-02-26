# Supabase Database Setup Guide

## 1. Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Sign up / Log in
3. Click **"New Project"**
4. Choose an organization, set a project name and database password
5. Select a region close to you
6. Click **"Create new project"** and wait for provisioning

## 2. Get API Keys

1. Go to **Settings → API** in your Supabase dashboard
2. Copy **Project URL** → paste into `.env` as `REACT_APP_SUPABASE_URL`
3. Copy **anon (public) key** → paste into `.env` as `REACT_APP_SUPABASE_ANON_KEY`

## 3. Create the Sales Table

Go to **SQL Editor** in the Supabase dashboard and run:

```sql
-- Create sales table
CREATE TABLE IF NOT EXISTS sales (
    id             BIGSERIAL PRIMARY KEY,
    order_id       VARCHAR(20)    UNIQUE NOT NULL,
    order_date     DATE           NOT NULL,
    customer_id    VARCHAR(20)    NOT NULL,
    customer_name  VARCHAR(100)   NOT NULL,
    region         VARCHAR(20)    NOT NULL,
    product_id     VARCHAR(20)    NOT NULL,
    product_name   VARCHAR(100)   NOT NULL,
    category       VARCHAR(50)    NOT NULL,
    quantity       INTEGER        NOT NULL CHECK (quantity > 0),
    unit_price     DECIMAL(10,2)  NOT NULL CHECK (unit_price >= 0),
    total_price    DECIMAL(10,2)  NOT NULL CHECK (total_price >= 0),
    created_at     TIMESTAMPTZ    DEFAULT NOW()
);

-- Create index for common queries
CREATE INDEX idx_sales_order_date  ON sales (order_date);
CREATE INDEX idx_sales_region      ON sales (region);
CREATE INDEX idx_sales_category    ON sales (category);
CREATE INDEX idx_sales_customer_id ON sales (customer_id);

-- Enable Row Level Security (recommended)
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

-- Allow anonymous read/write for demo purposes
-- ⚠️ For production, restrict this to authenticated users
CREATE POLICY "Allow anonymous access" ON sales
    FOR ALL
    USING (true)
    WITH CHECK (true);
```

## 4. (Optional) Seed Sample Data

```sql
INSERT INTO sales (order_id, order_date, customer_id, customer_name, region, product_id, product_name, category, quantity, unit_price, total_price) VALUES
('ORD-001', '2024-01-15', 'CUST-001', 'John Smith',      'North',     'PROD-001', 'Laptop Pro 15',       'Electronics',  2,  1299.99, 2599.98),
('ORD-002', '2024-01-18', 'CUST-002', 'Sarah Johnson',   'South',     'PROD-002', 'Wireless Mouse',      'Electronics',  5,    29.99,  149.95),
('ORD-003', '2024-01-22', 'CUST-003', 'Mike Wilson',      'East',      'PROD-003', 'Office Chair',        'Furniture',    1,   449.99,  449.99),
('ORD-004', '2024-02-01', 'CUST-004', 'Emily Brown',      'West',      'PROD-004', 'Desk Lamp',           'Furniture',    3,    79.99,  239.97),
('ORD-005', '2024-02-05', 'CUST-001', 'John Smith',      'North',     'PROD-005', 'USB-C Hub',           'Electronics',  4,    59.99,  239.96),
('ORD-006', '2024-02-10', 'CUST-005', 'Lisa Davis',      'South',     'PROD-006', 'Notebook Set',        'Stationery',   10,   12.99,  129.90),
('ORD-007', '2024-02-14', 'CUST-006', 'Tom Anderson',    'East',      'PROD-007', 'Monitor 27"',         'Electronics',  1,   599.99,  599.99),
('ORD-008', '2024-02-20', 'CUST-007', 'Anna Martinez',   'West',      'PROD-008', 'Keyboard Mechanical', 'Electronics',  2,   149.99,  299.98),
('ORD-009', '2024-03-01', 'CUST-008', 'David Lee',       'North',     'PROD-009', 'Webcam HD',           'Electronics',  3,    89.99,  269.97),
('ORD-010', '2024-03-05', 'CUST-002', 'Sarah Johnson',   'South',     'PROD-010', 'Pen Set Premium',     'Stationery',   6,    24.99,  149.94),
('ORD-011', '2024-03-10', 'CUST-009', 'Chris Taylor',    'East',      'PROD-011', 'Standing Desk',       'Furniture',    1,   799.99,  799.99),
('ORD-012', '2024-03-15', 'CUST-010', 'Rachel White',    'West',      'PROD-012', 'Headphones BT',       'Electronics',  2,   199.99,  399.98),
('ORD-013', '2024-03-20', 'CUST-003', 'Mike Wilson',      'East',      'PROD-001', 'Laptop Pro 15',       'Electronics',  1,  1299.99, 1299.99),
('ORD-014', '2024-04-01', 'CUST-011', 'Karen Harris',    'North',     'PROD-013', 'Printer Laser',       'Electronics',  1,   349.99,  349.99),
('ORD-015', '2024-04-05', 'CUST-012', 'Steven Clark',    'South',     'PROD-014', 'Paper A4 Box',        'Stationery',   20,    8.99,  179.80),
('ORD-016', '2024-04-10', 'CUST-004', 'Emily Brown',      'West',      'PROD-015', 'Bookshelf',           'Furniture',    1,   299.99,  299.99),
('ORD-017', '2024-04-15', 'CUST-013', 'James Robinson',  'East',      'PROD-003', 'Office Chair',        'Furniture',    2,   449.99,  899.98),
('ORD-018', '2024-04-20', 'CUST-014', 'Patricia Lewis',  'North',     'PROD-016', 'Tablet 10"',          'Electronics',  1,   499.99,  499.99),
('ORD-019', '2024-05-01', 'CUST-005', 'Lisa Davis',      'South',     'PROD-017', 'Marker Set',          'Stationery',   8,    15.99,  127.92),
('ORD-020', '2024-05-05', 'CUST-015', 'Robert Walker',   'West',      'PROD-018', 'Filing Cabinet',      'Furniture',    1,   189.99,  189.99);
```

## 5. Configure the App

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env`:
```
REACT_APP_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
REACT_APP_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Restart the dev server:
```bash
npm start
```

## 6. Verify Connection

- Open the app at `http://localhost:3000`
- Login and navigate to **Data Management**
- You should see a green chip: **● Supabase Connected**
- If credentials are missing or invalid, it will show: **● Local Mode** (amber)

## Architecture

```
React App
  └── DataContext (state management)
        ├── supabaseClient.js  →  Supabase SDK init
        └── services/
              └── salesService.js  →  CRUD operations
                    └── Supabase PostgreSQL (cloud)
```

All CRUD operations go through the service layer. If Supabase is not configured, the app falls back gracefully to local in-memory data.
