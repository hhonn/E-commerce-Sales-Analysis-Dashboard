import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import { isSupabaseConfigured } from '../supabaseClient';
import {
  fetchAllSales,
  insertSale,
  updateSale,
  deleteSaleById,
  bulkDeleteSales,
  bulkInsertSales,
} from '../services/salesService';

const DataContext = createContext();

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used within DataProvider');
  return context;
};

// Fallback mock data — used only when Supabase is not configured
const fallbackSalesData = [
  { OrderID: 'ORD00001', OrderDate: '2024-01-15', CustomerID: 'CUST0125', CustomerName: 'สมชาย ใจดี', Region: 'Central', ProductID: 'PROD001', ProductName: 'Smartphone Pro Max', Category: 'Electronics', Quantity: 2, UnitPrice: 15999.00, TotalPrice: 31998.00 },
  { OrderID: 'ORD00002', OrderDate: '2024-01-16', CustomerID: 'CUST0087', CustomerName: 'สมหญิง ดีมาก', Region: 'North', ProductID: 'PROD025', ProductName: 'Running Shoes', Category: 'Clothing', Quantity: 1, UnitPrice: 1899.50, TotalPrice: 1899.50 },
  { OrderID: 'ORD00003', OrderDate: '2024-02-10', CustomerID: 'CUST0042', CustomerName: 'ประยุทธ์ สุขใจ', Region: 'Central', ProductID: 'PROD015', ProductName: 'Coffee Maker Deluxe', Category: 'Home Goods', Quantity: 1, UnitPrice: 3499.00, TotalPrice: 3499.00 },
  { OrderID: 'ORD00004', OrderDate: '2024-02-18', CustomerID: 'CUST0156', CustomerName: 'วิไล สวยงาม', Region: 'South', ProductID: 'PROD032', ProductName: 'Python Programming Guide', Category: 'Books', Quantity: 3, UnitPrice: 450.00, TotalPrice: 1350.00 },
  { OrderID: 'ORD00005', OrderDate: '2024-03-05', CustomerID: 'CUST0198', CustomerName: 'สุรศักดิ์ เก่งกาจ', Region: 'East', ProductID: 'PROD008', ProductName: 'Laptop Gaming Ultra', Category: 'Electronics', Quantity: 1, UnitPrice: 32999.00, TotalPrice: 32999.00 },
  { OrderID: 'ORD00006', OrderDate: '2024-03-12', CustomerID: 'CUST0073', CustomerName: 'มานี รักเรียน', Region: 'Central', ProductID: 'PROD021', ProductName: 'Denim Jeans', Category: 'Clothing', Quantity: 2, UnitPrice: 899.00, TotalPrice: 1798.00 },
  { OrderID: 'ORD00007', OrderDate: '2024-04-08', CustomerID: 'CUST0234', CustomerName: 'ธนา มีเงิน', Region: 'West', ProductID: 'PROD004', ProductName: 'Wireless Earbuds Premium', Category: 'Electronics', Quantity: 2, UnitPrice: 4599.00, TotalPrice: 9198.00 },
  { OrderID: 'ORD00008', OrderDate: '2024-04-20', CustomerID: 'CUST0042', CustomerName: 'ประยุทธ์ สุขใจ', Region: 'Central', ProductID: 'PROD017', ProductName: 'Air Purifier HEPA', Category: 'Home Goods', Quantity: 1, UnitPrice: 5999.00, TotalPrice: 5999.00 },
  { OrderID: 'ORD00009', OrderDate: '2024-05-03', CustomerID: 'CUST0067', CustomerName: 'ชาย ว่องไว', Region: 'North', ProductID: 'PROD027', ProductName: 'Sports Leggings', Category: 'Clothing', Quantity: 3, UnitPrice: 699.00, TotalPrice: 2097.00 },
  { OrderID: 'ORD00010', OrderDate: '2024-05-15', CustomerID: 'CUST0189', CustomerName: 'พิมพ์ สวยสด', Region: 'South', ProductID: 'PROD036', ProductName: 'Data Science Handbook', Category: 'Books', Quantity: 1, UnitPrice: 890.00, TotalPrice: 890.00 },
  { OrderID: 'ORD00011', OrderDate: '2024-06-07', CustomerID: 'CUST0145', CustomerName: 'อนุชา ขยัน', Region: 'East', ProductID: 'PROD005', ProductName: 'Smart Watch Series 5', Category: 'Electronics', Quantity: 1, UnitPrice: 8999.00, TotalPrice: 8999.00 },
  { OrderID: 'ORD00012', OrderDate: '2024-06-18', CustomerID: 'CUST0092', CustomerName: 'วันดี มีสุข', Region: 'Central', ProductID: 'PROD019', ProductName: 'Blender Pro 1200W', Category: 'Home Goods', Quantity: 1, UnitPrice: 2799.00, TotalPrice: 2799.00 },
  { OrderID: 'ORD00013', OrderDate: '2024-07-10', CustomerID: 'CUST0221', CustomerName: 'สมพร สุขสันต์', Region: 'West', ProductID: 'PROD023', ProductName: 'Winter Jacket', Category: 'Clothing', Quantity: 1, UnitPrice: 2499.00, TotalPrice: 2499.00 },
  { OrderID: 'ORD00014', OrderDate: '2024-07-25', CustomerID: 'CUST0158', CustomerName: 'ประภา งามสง่า', Region: 'Central', ProductID: 'PROD002', ProductName: '4K Smart TV 55"', Category: 'Electronics', Quantity: 1, UnitPrice: 18999.00, TotalPrice: 18999.00 },
  { OrderID: 'ORD00015', OrderDate: '2024-08-12', CustomerID: 'CUST0076', CustomerName: 'บุญมี มากมาย', Region: 'North', ProductID: 'PROD038', ProductName: 'Business Strategy 101', Category: 'Books', Quantity: 2, UnitPrice: 650.00, TotalPrice: 1300.00 },
  { OrderID: 'ORD00016', OrderDate: '2024-08-28', CustomerID: 'CUST0203', CustomerName: 'ณัฐพล เด่นดี', Region: 'South', ProductID: 'PROD016', ProductName: 'Vacuum Cleaner Robot', Category: 'Home Goods', Quantity: 1, UnitPrice: 7499.00, TotalPrice: 7499.00 },
  { OrderID: 'ORD00017', OrderDate: '2024-09-05', CustomerID: 'CUST0134', CustomerName: 'สุภาพร งามล้ำ', Region: 'East', ProductID: 'PROD029', ProductName: 'Casual Sneakers', Category: 'Clothing', Quantity: 1, UnitPrice: 1599.00, TotalPrice: 1599.00 },
  { OrderID: 'ORD00018', OrderDate: '2024-09-20', CustomerID: 'CUST0125', CustomerName: 'สมชาย ใจดี', Region: 'Central', ProductID: 'PROD007', ProductName: 'Gaming Mouse RGB', Category: 'Electronics', Quantity: 2, UnitPrice: 1299.00, TotalPrice: 2598.00 },
  { OrderID: 'ORD00019', OrderDate: '2024-10-08', CustomerID: 'CUST0245', CustomerName: 'ชุติมา รักสวย', Region: 'West', ProductID: 'PROD022', ProductName: 'Rice Cooker Smart', Category: 'Home Goods', Quantity: 1, UnitPrice: 1899.00, TotalPrice: 1899.00 },
  { OrderID: 'ORD00020', OrderDate: '2024-10-22', CustomerID: 'CUST0089', CustomerName: 'วิทยา ฉลาด', Region: 'Central', ProductID: 'PROD040', ProductName: 'Machine Learning Basics', Category: 'Books', Quantity: 1, UnitPrice: 950.00, TotalPrice: 950.00 },
];

const REGIONS = ['North', 'South', 'East', 'West', 'Central'];
const CATEGORIES = ['Electronics', 'Clothing', 'Home Goods', 'Books'];

export function DataProvider({ children }) {
  const [salesData, setSalesData] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbMode, setDbMode] = useState('loading'); // 'supabase' | 'local' | 'loading'

  // ---- Notification System ----
  const addNotification = useCallback((severity, message) => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, severity, message, open: true }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 4000);
  }, []);

  const dismissNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  // ---- Load Initial Data ----
  useEffect(() => {
    async function loadData() {
      if (isSupabaseConfigured()) {
        try {
          // Timeout: if Supabase doesn't respond in 5s, use local data
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('timeout')), 5000)
          );
          const fetchPromise = fetchAllSales();
          const { data, error } = await Promise.race([fetchPromise, timeoutPromise]);
          if (!error && data && data.length > 0) {
            setSalesData(data);
            setDbMode('supabase');
            setLoading(false);
            return;
          }
        } catch (err) {
          console.warn('Supabase data fetch failed, using local data:', err.message);
        }
      }
      // Fallback to local mock data
      setSalesData(fallbackSalesData);
      setDbMode('local');
      setLoading(false);
    }
    loadData();
  }, []);

  // ---- CRUD Operations ----
  const addSale = useCallback(async (newSale) => {
    if (dbMode === 'supabase') {
      const { error } = await insertSale(newSale);
      if (error) {
        addNotification('error', `Failed to add: ${error}`);
        return false;
      }
    }
    setSalesData(prev => [...prev, newSale]);
    addNotification('success', `Added order ${newSale.OrderID}`);
    return true;
  }, [dbMode, addNotification]);

  const editSale = useCallback(async (updatedSale) => {
    if (dbMode === 'supabase') {
      const { error } = await updateSale(updatedSale);
      if (error) {
        addNotification('error', `Failed to update: ${error}`);
        return false;
      }
    }
    setSalesData(prev => prev.map(s => s.OrderID === updatedSale.OrderID ? updatedSale : s));
    addNotification('info', `Updated order ${updatedSale.OrderID}`);
    return true;
  }, [dbMode, addNotification]);

  const deleteSale = useCallback(async (orderId) => {
    if (dbMode === 'supabase') {
      const { error } = await deleteSaleById(orderId);
      if (error) {
        addNotification('error', `Failed to delete: ${error}`);
        return false;
      }
    }
    setSalesData(prev => prev.filter(s => s.OrderID !== orderId));
    addNotification('warning', `Deleted order ${orderId}`);
    return true;
  }, [dbMode, addNotification]);

  const bulkDelete = useCallback(async (orderIds) => {
    if (dbMode === 'supabase') {
      const { error } = await bulkDeleteSales(orderIds);
      if (error) {
        addNotification('error', `Failed to delete: ${error}`);
        return false;
      }
    }
    setSalesData(prev => prev.filter(s => !orderIds.includes(s.OrderID)));
    addNotification('warning', `Deleted ${orderIds.length} orders`);
    return true;
  }, [dbMode, addNotification]);

  const importData = useCallback(async (data) => {
    if (dbMode === 'supabase') {
      const { error } = await bulkInsertSales(data);
      if (error) {
        addNotification('error', `Failed to import: ${error}`);
        return false;
      }
    }
    setSalesData(prev => [...prev, ...data]);
    addNotification('success', `Imported ${data.length} records`);
    return true;
  }, [dbMode, addNotification]);

  // ---- Computed Analytics ----
  const analytics = useMemo(() => {
    if (salesData.length === 0) return null;

    const totalRevenue = salesData.reduce((sum, s) => sum + s.TotalPrice, 0);
    const totalOrders = salesData.length;
    const totalQuantity = salesData.reduce((sum, s) => sum + s.Quantity, 0);
    const avgOrderValue = totalRevenue / totalOrders;
    const prices = salesData.map(s => s.TotalPrice).sort((a, b) => a - b);
    const median = prices.length % 2 === 0
      ? (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2
      : prices[Math.floor(prices.length / 2)];

    // By Region
    const byRegion = REGIONS.map(region => {
      const regionData = salesData.filter(s => s.Region === region);
      return {
        name: region,
        revenue: regionData.reduce((sum, s) => sum + s.TotalPrice, 0),
        orders: regionData.length,
        avgOrder: regionData.length > 0 ? regionData.reduce((sum, s) => sum + s.TotalPrice, 0) / regionData.length : 0,
      };
    }).sort((a, b) => b.revenue - a.revenue);

    // By Category
    const byCategory = CATEGORIES.map(cat => {
      const catData = salesData.filter(s => s.Category === cat);
      return {
        name: cat,
        revenue: catData.reduce((sum, s) => sum + s.TotalPrice, 0),
        orders: catData.length,
        quantity: catData.reduce((sum, s) => sum + s.Quantity, 0),
      };
    }).sort((a, b) => b.revenue - a.revenue);

    // Monthly Trend
    const monthlyMap = {};
    salesData.forEach(s => {
      const month = s.OrderDate.substring(0, 7);
      if (!monthlyMap[month]) monthlyMap[month] = { revenue: 0, orders: 0, quantity: 0 };
      monthlyMap[month].revenue += s.TotalPrice;
      monthlyMap[month].orders += 1;
      monthlyMap[month].quantity += s.Quantity;
    });
    const monthlyTrend = Object.entries(monthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({
        month,
        label: new Date(month + '-01').toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        ...data,
      }));

    // Top Products
    const productMap = {};
    salesData.forEach(s => {
      if (!productMap[s.ProductName]) productMap[s.ProductName] = { revenue: 0, quantity: 0, orders: 0, category: s.Category };
      productMap[s.ProductName].revenue += s.TotalPrice;
      productMap[s.ProductName].quantity += s.Quantity;
      productMap[s.ProductName].orders += 1;
    });
    const topProducts = Object.entries(productMap)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Top Customers
    const customerMap = {};
    salesData.forEach(s => {
      if (!customerMap[s.CustomerID]) customerMap[s.CustomerID] = { name: s.CustomerName, revenue: 0, orders: 0, lastOrder: s.OrderDate };
      customerMap[s.CustomerID].revenue += s.TotalPrice;
      customerMap[s.CustomerID].orders += 1;
      if (s.OrderDate > customerMap[s.CustomerID].lastOrder) customerMap[s.CustomerID].lastOrder = s.OrderDate;
    });
    const topCustomers = Object.entries(customerMap)
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Repeat customers
    const repeatCustomers = Object.values(customerMap).filter(c => c.orders > 1).length;
    const uniqueCustomers = Object.keys(customerMap).length;

    // Daily trend for Moving Average chart
    const dailyMap = {};
    salesData.forEach(s => {
      if (!dailyMap[s.OrderDate]) dailyMap[s.OrderDate] = 0;
      dailyMap[s.OrderDate] += s.TotalPrice;
    });
    const dailyTrend = Object.entries(dailyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, revenue]) => ({ date, revenue }));

    const maPeriod = Math.min(3, dailyTrend.length);
    const dailyWithMA = dailyTrend.map((item, idx) => {
      if (idx < maPeriod - 1) return { ...item, ma: null };
      const slice = dailyTrend.slice(idx - maPeriod + 1, idx + 1);
      const ma = slice.reduce((s, x) => s + x.revenue, 0) / maPeriod;
      return { ...item, ma: Math.round(ma * 100) / 100 };
    });

    // Standard deviation
    const mean = totalRevenue / totalOrders;
    const variance = salesData.reduce((sum, s) => sum + Math.pow(s.TotalPrice - mean, 2), 0) / totalOrders;
    const stdDev = Math.sqrt(variance);

    return {
      totalRevenue,
      totalOrders,
      totalQuantity,
      avgOrderValue,
      median,
      stdDev,
      minPrice: prices[0],
      maxPrice: prices[prices.length - 1],
      byRegion,
      byCategory,
      monthlyTrend,
      topProducts,
      topCustomers,
      repeatCustomers,
      uniqueCustomers,
      dailyWithMA,
      customerRetentionRate: uniqueCustomers > 0 ? (repeatCustomers / uniqueCustomers * 100) : 0,
    };
  }, [salesData]);

  const value = {
    salesData,
    analytics,
    notifications,
    loading,
    dbMode,
    addSale,
    editSale,
    deleteSale,
    bulkDelete,
    importData,
    addNotification,
    dismissNotification,
    REGIONS,
    CATEGORIES,
  };

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
}