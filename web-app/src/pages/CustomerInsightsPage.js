import React, { useState } from 'react';
import {
  Box, Paper, Typography, Grid, Card, CardContent, Chip,
  Stack, Avatar, LinearProgress,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
} from '@mui/material';
import {
  People as PeopleIcon,
  PersonAdd as PersonAddIcon,
  Repeat as RepeatIcon,
  ShoppingBag as ShoppingBagIcon,

} from '@mui/icons-material';
import {
  PieChart, Pie, Cell, ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { useData } from '../contexts/DataContext';
import { useThemeMode } from '../contexts/ThemeContext';

const COLORS = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#3b82f6'];

const formatCurrency = (value) => {
  if (value >= 1000) return `฿${(value / 1000).toFixed(1)}K`;
  return `฿${value.toFixed(0)}`;
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <Paper sx={{ p: 1.5, borderRadius: 2, boxShadow: 3 }}>
      <Typography variant="caption" sx={{ fontWeight: 600 }}>{label}</Typography>
      {payload.map((entry, idx) => (
        <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mt: 0.5 }}>
          <Typography variant="caption" sx={{ color: entry.color }}>{entry.name}</Typography>
          <Typography variant="caption" sx={{ fontWeight: 700 }}>
            {typeof entry.value === 'number' && entry.value > 100 ? formatCurrency(entry.value) : entry.value}
          </Typography>
        </Box>
      ))}
    </Paper>
  );
};

function CustomerInsightsPage() {
  const { analytics, salesData } = useData();
  const { mode } = useThemeMode();
  const [segmentView] = useState('value'); // eslint-disable-line no-unused-vars

  if (!analytics) return null;

  const gridColor = mode === 'dark' ? '#334155' : '#e2e8f0';
  const textColor = mode === 'dark' ? '#94a3b8' : '#64748b';

  // Customer segmentation by spending
  const customerSegments = (() => {
    const segments = { VIP: [], Regular: [], Occasional: [] };
    analytics.topCustomers.forEach(c => {
      if (c.revenue > 10000) segments.VIP.push(c);
      else if (c.revenue > 3000) segments.Regular.push(c);
      else segments.Occasional.push(c);
    });
    return [
      { name: 'VIP', count: segments.VIP.length, color: '#f59e0b', icon: '👑', desc: '> ฿10,000' },
      { name: 'Regular', count: segments.Regular.length, color: '#6366f1', icon: '⭐', desc: '฿3,000 - ฿10,000' },
      { name: 'Occasional', count: segments.Occasional.length, color: '#94a3b8', icon: '🛒', desc: '< ฿3,000' },
    ];
  })();

  // Purchase frequency distribution
  // Region customer distribution
  const regionCustomers = (() => {
    const map = {};
    salesData.forEach(s => {
      if (!map[s.Region]) map[s.Region] = new Set();
      map[s.Region].add(s.CustomerID);
    });
    return Object.entries(map).map(([region, customers]) => ({
      name: region,
      customers: customers.size,
    })).sort((a, b) => b.customers - a.customers);
  })();

  // Scatter plot data: orders vs revenue per customer
  const scatterData = analytics.topCustomers.map(c => ({
    name: c.name,
    orders: c.orders,
    revenue: c.revenue,
  }));

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>Customer Insights</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Understanding customer behavior and segmentation across {analytics.uniqueCustomers} customers
        </Typography>
      </Box>

      {/* KPI Row */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {[
          { title: 'Total Customers', value: analytics.uniqueCustomers, icon: <PeopleIcon />, color: '#6366f1' },
          { title: 'Repeat Customers', value: analytics.repeatCustomers, icon: <RepeatIcon />, color: '#10b981' },
          { title: 'Retention Rate', value: `${analytics.customerRetentionRate.toFixed(1)}%`, icon: <PersonAddIcon />, color: '#ec4899' },
          { title: 'Avg Revenue/Customer', value: formatCurrency(analytics.totalRevenue / analytics.uniqueCustomers), icon: <ShoppingBagIcon />, color: '#f59e0b' },
        ].map((kpi) => (
          <Grid item xs={12} sm={6} md={3} key={kpi.title}>
            <Card>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500, textTransform: 'uppercase', fontSize: '0.65rem' }}>
                      {kpi.title}
                    </Typography>
                    <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5 }}>{kpi.value}</Typography>
                  </Box>
                  <Box sx={{ width: 44, height: 44, borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: `${kpi.color}15`, color: kpi.color }}>
                    {kpi.icon}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Customer Segments + Scatter */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Customer Segments</Typography>
            <Stack spacing={2}>
              {customerSegments.map((seg) => (
                <Box key={seg.name} sx={{
                  p: 2, borderRadius: 2,
                  bgcolor: `${seg.color}08`,
                  border: `1px solid ${seg.color}20`,
                }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography sx={{ fontSize: '1.2rem' }}>{seg.icon}</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{seg.name}</Typography>
                    </Box>
                    <Chip label={`${seg.count} customers`} size="small" sx={{ height: 22, fontSize: '0.7rem', fontWeight: 600, bgcolor: `${seg.color}15`, color: seg.color }} />
                  </Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>Spending: {seg.desc}</Typography>
                  <LinearProgress
                    variant="determinate"
                    value={(seg.count / Math.max(...customerSegments.map(s => s.count))) * 100}
                    sx={{ mt: 1, height: 6, borderRadius: 3, bgcolor: `${seg.color}10`, '& .MuiLinearProgress-bar': { bgcolor: seg.color, borderRadius: 3 } }}
                  />
                </Box>
              ))}
            </Stack>
          </Paper>
        </Grid>

        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>Customer Value Distribution</Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 2 }}>
              Orders vs Revenue per customer
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="orders" name="Orders" tick={{ fontSize: 12, fill: textColor }} label={{ value: 'Number of Orders', position: 'insideBottom', offset: -5, style: { fontSize: 12, fill: textColor } }} />
                <YAxis dataKey="revenue" name="Revenue" tick={{ fontSize: 12, fill: textColor }} tickFormatter={formatCurrency} />
                <Tooltip content={<CustomTooltip />} />
                <Scatter name="Customers" data={scatterData} fill="#6366f1">
                  {scatterData.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Region Distribution + Top Customers Table */}
      <Grid container spacing={2.5}>
        <Grid item xs={12} md={5}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>Customers by Region</Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 2 }}>Distribution across regions</Typography>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={regionCustomers}
                  cx="50%" cy="50%"
                  innerRadius={50} outerRadius={80}
                  paddingAngle={4}
                  dataKey="customers"
                  nameKey="name"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {regionCustomers.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        <Grid item xs={12} md={7}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Top Customers</Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Rank</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Customer</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Orders</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Revenue</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Last Order</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {analytics.topCustomers.slice(0, 8).map((customer, idx) => (
                    <TableRow key={customer.id} sx={{ '&:hover': { bgcolor: 'action.hover' } }}>
                      <TableCell>
                        {idx < 3 ? (
                          <Avatar sx={{
                            width: 26, height: 26, fontSize: '0.7rem', fontWeight: 700,
                            bgcolor: COLORS[idx] + '20',
                            color: COLORS[idx],
                          }}>
                            {idx + 1}
                          </Avatar>
                        ) : (
                          <Typography variant="body2" sx={{ color: 'text.secondary', pl: 0.5 }}>{idx + 1}</Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{customer.name}</Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{customer.id}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Chip label={customer.orders} size="small" sx={{ height: 22, fontWeight: 600, fontSize: '0.75rem' }} />
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" sx={{ fontWeight: 700, color: COLORS[0] }}>
                          {formatCurrency(customer.revenue)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {customer.lastOrder}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

export default CustomerInsightsPage;