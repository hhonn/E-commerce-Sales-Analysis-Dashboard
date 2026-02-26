import React, { useState } from 'react';
import {
    Box, Paper, Typography, Grid, Card, CardContent, ToggleButtonGroup,
    ToggleButton, Chip, Stack, Divider,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import {
    TrendingUp as TrendingUpIcon,
    ShoppingCart as ShoppingCartIcon,
    AttachMoney as MoneyIcon,
    Inventory as InventoryIcon,
    ArrowUpward as ArrowUpIcon,
    ArrowDownward as ArrowDownIcon,
} from '@mui/icons-material';
import {
    AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    ComposedChart, Line, RadarChart, Radar, PolarGrid, PolarAngleAxis,
    PolarRadiusAxis,
} from 'recharts';
import { useData } from '../contexts/DataContext';
import { useThemeMode } from '../contexts/ThemeContext';

const CHART_COLORS = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#3b82f6', '#8b5cf6', '#ef4444', '#14b8a6'];

// Format currency
const formatCurrency = (value) => {
    if (value >= 1000000) return `฿${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `฿${(value / 1000).toFixed(1)}K`;
    return `฿${value.toFixed(0)}`;
};

// Custom Tooltip component
const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
        <Paper sx={{ p: 1.5, borderRadius: 2, boxShadow: 3, maxWidth: 220 }}>
            <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                {label}
            </Typography>
            {payload.map((entry, idx) => (
                <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mt: 0.5 }}>
                    <Typography variant="caption" sx={{ color: entry.color, fontWeight: 500 }}>
                        {entry.name}
                    </Typography>
                    <Typography variant="caption" sx={{ fontWeight: 700 }}>
                        {typeof entry.value === 'number' && entry.value > 100
                            ? formatCurrency(entry.value)
                            : entry.value}
                    </Typography>
                </Box>
            ))}
        </Paper>
    );
};

function KPICard({ title, value, subtitle, icon, color, trend }) {
    return (
        <Card sx={{
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
                content: '""',
                position: 'absolute',
                top: 0, left: 0, right: 0,
                height: 4,
                background: `linear-gradient(90deg, ${color} 0%, ${color}80 100%)`,
            },
        }}>
            <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box>
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.65rem' }}>
                            {title}
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5, mb: 0.5, fontSize: { xs: '1.5rem', sm: '1.8rem' } }}>
                            {value}
                        </Typography>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                            {trend && (
                                <Chip
                                    size="small"
                                    icon={trend > 0 ? <ArrowUpIcon sx={{ fontSize: 14 }} /> : <ArrowDownIcon sx={{ fontSize: 14 }} />}
                                    label={`${Math.abs(trend)}%`}
                                    sx={{
                                        height: 22, fontSize: '0.7rem', fontWeight: 600,
                                        bgcolor: trend > 0 ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                                        color: trend > 0 ? 'success.main' : 'error.main',
                                        '& .MuiChip-icon': { color: 'inherit' },
                                    }}
                                />
                            )}
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem' }}>
                                {subtitle}
                            </Typography>
                        </Stack>
                    </Box>
                    <Box sx={{
                        width: 48, height: 48, borderRadius: 2,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        bgcolor: `${color}15`,
                        color: color,
                    }}>
                        {icon}
                    </Box>
                </Box>
            </CardContent>
        </Card>
    );
}

function DashboardPage() {
    const { analytics, salesData, loading } = useData();
    const { mode } = useThemeMode();
    const theme = useTheme(); // eslint-disable-line no-unused-vars
    const [chartView, setChartView] = useState('revenue');

    if (loading || !analytics) return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
            <Box sx={{ textAlign: 'center' }}>
                <Box sx={{ width: 40, height: 40, border: '3px solid', borderColor: 'primary.main', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', mx: 'auto', mb: 2, '@keyframes spin': { to: { transform: 'rotate(360deg)' } } }} />
                <Typography variant="body2" color="text.secondary">Loading analytics...</Typography>
            </Box>
        </Box>
    );

    const gridColor = mode === 'dark' ? '#334155' : '#e2e8f0';
    const textColor = mode === 'dark' ? '#94a3b8' : '#64748b';

    // Radar chart data for regional comparison
    const radarData = analytics.byRegion.map(r => ({
        region: r.name,
        revenue: r.revenue,
        orders: r.orders * 1000, // scale for visibility
        avgOrder: r.avgOrder,
    }));

    return (
        <Box>
            {/* Page Title */}
            <Box sx={{ mb: 3 }}>
                <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>
                    Dashboard Overview
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Real-time analytics from {salesData.length} sales records
                </Typography>
            </Box>

            {/* KPI Cards */}
            <Grid container spacing={2.5} sx={{ mb: 3 }}>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Total Revenue"
                        value={formatCurrency(analytics.totalRevenue)}
                        subtitle="all time"
                        icon={<MoneyIcon />}
                        color="#6366f1"
                        trend={12.5}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Total Orders"
                        value={analytics.totalOrders.toLocaleString()}
                        subtitle="transactions"
                        icon={<ShoppingCartIcon />}
                        color="#ec4899"
                        trend={8.2}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Avg Order Value"
                        value={formatCurrency(analytics.avgOrderValue)}
                        subtitle="per order"
                        icon={<TrendingUpIcon />}
                        color="#10b981"
                        trend={-2.1}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Total Items Sold"
                        value={analytics.totalQuantity.toLocaleString()}
                        subtitle="units"
                        icon={<InventoryIcon />}
                        color="#f59e0b"
                        trend={15.3}
                    />
                </Grid>
            </Grid>

            {/* Revenue Trend + Category Breakdown */}
            <Grid container spacing={2.5} sx={{ mb: 3 }}>
                {/* Revenue Trend Chart */}
                <Grid item xs={12} md={8}>
                    <Paper sx={{ p: 3 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Box>
                                <Typography variant="h6" sx={{ fontWeight: 700 }}>Revenue Trend</Typography>
                                <Typography variant="caption" sx={{ color: 'text.secondary' }}>Monthly performance overview</Typography>
                            </Box>
                            <ToggleButtonGroup
                                value={chartView}
                                exclusive
                                onChange={(e, v) => v && setChartView(v)}
                                size="small"
                                sx={{ '& .MuiToggleButton-root': { textTransform: 'none', px: 1.5, py: 0.3, fontSize: '0.75rem' } }}
                            >
                                <ToggleButton value="revenue">Revenue</ToggleButton>
                                <ToggleButton value="orders">Orders</ToggleButton>
                                <ToggleButton value="combined">Combined</ToggleButton>
                            </ToggleButtonGroup>
                        </Box>
                        <ResponsiveContainer width="100%" height={320}>
                            {chartView === 'combined' ? (
                                <ComposedChart data={analytics.monthlyTrend}>
                                    <defs>
                                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: textColor }} />
                                    <YAxis yAxisId="left" tick={{ fontSize: 12, fill: textColor }} tickFormatter={formatCurrency} />
                                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12, fill: textColor }} />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Legend />
                                    <Area yAxisId="left" type="monotone" dataKey="revenue" name="Revenue" stroke="#6366f1" fill="url(#colorRevenue)" strokeWidth={2} />
                                    <Line yAxisId="right" type="monotone" dataKey="orders" name="Orders" stroke="#ec4899" strokeWidth={2} dot={{ r: 4 }} />
                                </ComposedChart>
                            ) : (
                                <AreaChart data={analytics.monthlyTrend}>
                                    <defs>
                                        <linearGradient id="colorMain" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={chartView === 'revenue' ? '#6366f1' : '#ec4899'} stopOpacity={0.3} />
                                            <stop offset="95%" stopColor={chartView === 'revenue' ? '#6366f1' : '#ec4899'} stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: textColor }} />
                                    <YAxis tick={{ fontSize: 12, fill: textColor }} tickFormatter={chartView === 'revenue' ? formatCurrency : undefined} />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Area
                                        type="monotone"
                                        dataKey={chartView}
                                        name={chartView === 'revenue' ? 'Revenue' : 'Orders'}
                                        stroke={chartView === 'revenue' ? '#6366f1' : '#ec4899'}
                                        fill="url(#colorMain)"
                                        strokeWidth={2.5}
                                        dot={{ r: 4, strokeWidth: 2 }}
                                        activeDot={{ r: 6 }}
                                    />
                                </AreaChart>
                            )}
                        </ResponsiveContainer>
                    </Paper>
                </Grid>

                {/* Category Breakdown Pie */}
                <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 3, height: '100%' }}>
                        <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>Category Breakdown</Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>Revenue by product category</Typography>
                        <ResponsiveContainer width="100%" height={220}>
                            <PieChart>
                                <Pie
                                    data={analytics.byCategory}
                                    cx="50%" cy="50%"
                                    innerRadius={55} outerRadius={85}
                                    paddingAngle={4}
                                    dataKey="revenue"
                                    nameKey="name"
                                >
                                    {analytics.byCategory.map((_, idx) => (
                                        <Cell key={idx} fill={CHART_COLORS[idx]} />
                                    ))}
                                </Pie>
                                <Tooltip content={<CustomTooltip />} />
                            </PieChart>
                        </ResponsiveContainer>
                        {/* Legend */}
                        <Stack spacing={1} sx={{ mt: 1 }}>
                            {analytics.byCategory.map((cat, idx) => (
                                <Box key={cat.name} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: CHART_COLORS[idx] }} />
                                        <Typography variant="caption" sx={{ fontWeight: 500 }}>{cat.name}</Typography>
                                    </Box>
                                    <Typography variant="caption" sx={{ fontWeight: 700 }}>
                                        {formatCurrency(cat.revenue)}
                                    </Typography>
                                </Box>
                            ))}
                        </Stack>
                    </Paper>
                </Grid>
            </Grid>

            {/* Regional Performance + Top Products */}
            <Grid container spacing={2.5} sx={{ mb: 3 }}>
                {/* Regional Performance Bar Chart */}
                <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>Regional Performance</Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', mb: 2, display: 'block' }}>Revenue by region</Typography>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={analytics.byRegion} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                                <XAxis type="number" tick={{ fontSize: 12, fill: textColor }} tickFormatter={formatCurrency} />
                                <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: textColor }} width={60} />
                                <Tooltip content={<CustomTooltip />} />
                                <Bar dataKey="revenue" name="Revenue" radius={[0, 6, 6, 0]} barSize={24}>
                                    {analytics.byRegion.map((_, idx) => (
                                        <Cell key={idx} fill={CHART_COLORS[idx]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>

                {/* Top Products Table */}
                <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>Top Products</Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', mb: 2, display: 'block' }}>Best performing products by revenue</Typography>
                        <Stack spacing={1.5}>
                            {analytics.topProducts.slice(0, 6).map((product, idx) => (
                                <Box key={product.name}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                            <Typography variant="caption" sx={{
                                                width: 24, height: 24, borderRadius: '50%',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                fontWeight: 700, fontSize: '0.7rem',
                                                bgcolor: idx < 3 ? `${CHART_COLORS[idx]}15` : 'action.hover',
                                                color: idx < 3 ? CHART_COLORS[idx] : 'text.secondary',
                                            }}>
                                                {idx + 1}
                                            </Typography>
                                            <Box>
                                                <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.8rem' }} noWrap>
                                                    {product.name}
                                                </Typography>
                                                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem' }}>
                                                    {product.category} &bull; {product.quantity} units
                                                </Typography>
                                            </Box>
                                        </Box>
                                        <Typography variant="body2" sx={{ fontWeight: 700, color: CHART_COLORS[idx % CHART_COLORS.length] }}>
                                            {formatCurrency(product.revenue)}
                                        </Typography>
                                    </Box>
                                    {/* Progress bar */}
                                    <Box sx={{
                                        height: 4, borderRadius: 2, bgcolor: 'action.hover',
                                        ml: 5, overflow: 'hidden',
                                    }}>
                                        <Box sx={{
                                            height: '100%',
                                            borderRadius: 2,
                                            width: `${(product.revenue / analytics.topProducts[0].revenue) * 100}%`,
                                            bgcolor: CHART_COLORS[idx % CHART_COLORS.length],
                                            transition: 'width 1s ease',
                                        }} />
                                    </Box>
                                    {idx < analytics.topProducts.slice(0, 6).length - 1 && <Divider sx={{ mt: 1.5 }} />}
                                </Box>
                            ))}
                        </Stack>
                    </Paper>
                </Grid>
            </Grid>

            {/* Regional Radar + Quick Stats */}
            <Grid container spacing={2.5}>
                <Grid item xs={12} md={5}>
                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>Regional Comparison</Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>Multi-dimensional analysis</Typography>
                        <ResponsiveContainer width="100%" height={280}>
                            <RadarChart data={radarData}>
                                <PolarGrid stroke={gridColor} />
                                <PolarAngleAxis dataKey="region" tick={{ fontSize: 12, fill: textColor }} />
                                <PolarRadiusAxis tick={{ fontSize: 10, fill: textColor }} />
                                <Radar name="Revenue" dataKey="revenue" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} />
                                <Radar name="Avg Order" dataKey="avgOrder" stroke="#ec4899" fill="#ec4899" fillOpacity={0.15} />
                                <Tooltip content={<CustomTooltip />} />
                                <Legend />
                            </RadarChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>
                <Grid item xs={12} md={7}>
                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Quick Statistics</Typography>
                        <Grid container spacing={2}>
                            {[
                                { label: 'Median Order', value: formatCurrency(analytics.median), color: '#6366f1' },
                                { label: 'Std Deviation', value: formatCurrency(analytics.stdDev), color: '#ec4899' },
                                { label: 'Min Order', value: formatCurrency(analytics.minPrice), color: '#10b981' },
                                { label: 'Max Order', value: formatCurrency(analytics.maxPrice), color: '#f59e0b' },
                                { label: 'Unique Customers', value: analytics.uniqueCustomers.toString(), color: '#3b82f6' },
                                { label: 'Repeat Rate', value: `${analytics.customerRetentionRate.toFixed(1)}%`, color: '#8b5cf6' },
                            ].map((stat) => (
                                <Grid item xs={6} sm={4} key={stat.label}>
                                    <Box sx={{
                                        p: 2, borderRadius: 2,
                                        bgcolor: `${stat.color}08`,
                                        border: `1px solid ${stat.color}20`,
                                        textAlign: 'center',
                                    }}>
                                        <Typography variant="h5" sx={{ fontWeight: 800, color: stat.color }}>
                                            {stat.value}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                                            {stat.label}
                                        </Typography>
                                    </Box>
                                </Grid>
                            ))}
                        </Grid>
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
}

export default DashboardPage;