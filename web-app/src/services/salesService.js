import { supabase, isSupabaseConfigured } from '../supabaseClient';

// Map frontend field names → database column names
const toDbRow = (sale) => ({
  order_id: sale.OrderID,
  order_date: sale.OrderDate,
  customer_id: sale.CustomerID,
  customer_name: sale.CustomerName,
  region: sale.Region,
  product_id: sale.ProductID,
  product_name: sale.ProductName,
  category: sale.Category,
  quantity: sale.Quantity,
  unit_price: sale.UnitPrice,
  total_price: sale.TotalPrice,
});

// Map database column names → frontend field names
const toFrontend = (row) => ({
  OrderID: row.order_id,
  OrderDate: row.order_date,
  CustomerID: row.customer_id,
  CustomerName: row.customer_name,
  Region: row.region,
  ProductID: row.product_id,
  ProductName: row.product_name,
  Category: row.category,
  Quantity: row.quantity,
  UnitPrice: parseFloat(row.unit_price),
  TotalPrice: parseFloat(row.total_price),
});

/* Fetch all sales records sorted by order_date descending */
export async function fetchAllSales() {
  if (!isSupabaseConfigured()) return { data: null, error: 'Supabase not configured' };

  const { data, error } = await supabase
    .from('sales')
    .select('*')
    .order('order_date', { ascending: true });

  if (error) return { data: null, error: error.message };
  return { data: data.map(toFrontend), error: null };
}

/* Insert a single sale record */
export async function insertSale(sale) {
  if (!isSupabaseConfigured()) return { data: null, error: 'Supabase not configured' };

  const { data, error } = await supabase
    .from('sales')
    .insert(toDbRow(sale))
    .select();

  if (error) return { data: null, error: error.message };
  return { data: data.map(toFrontend)[0], error: null };
}

/* Update a sale record by order_id */
export async function updateSale(sale) {
  if (!isSupabaseConfigured()) return { data: null, error: 'Supabase not configured' };

  const { data, error } = await supabase
    .from('sales')
    .update(toDbRow(sale))
    .eq('order_id', sale.OrderID)
    .select();

  if (error) return { data: null, error: error.message };
  return { data: data.map(toFrontend)[0], error: null };
}

/* Delete a single sale record by order_id */
export async function deleteSaleById(orderId) {
  if (!isSupabaseConfigured()) return { error: 'Supabase not configured' };

  const { error } = await supabase
    .from('sales')
    .delete()
    .eq('order_id', orderId);

  return { error: error?.message || null };
}

/* Delete multiple sale records by order_ids */
export async function bulkDeleteSales(orderIds) {
  if (!isSupabaseConfigured()) return { error: 'Supabase not configured' };

  const { error } = await supabase
    .from('sales')
    .delete()
    .in('order_id', orderIds);

  return { error: error?.message || null };
}

/* Insert multiple sale records (for CSV import) */
export async function bulkInsertSales(sales) {
  if (!isSupabaseConfigured()) return { data: null, error: 'Supabase not configured' };

  const rows = sales.map(toDbRow);
  const { data, error } = await supabase
    .from('sales')
    .insert(rows)
    .select();

  if (error) return { data: null, error: error.message };
  return { data: data.map(toFrontend), error: null };
}