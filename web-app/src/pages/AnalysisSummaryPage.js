import React from 'react';
import {
  Box, Paper, Typography, Grid, Card, CardContent, Chip,
  Stack, Divider,
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  ShowChart as ChartIcon,
  Assessment as AssessmentIcon,
} from '@mui/icons-material';
import {
  Area, BarChart, Bar, Line, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  ComposedChart, ReferenceLine,
} from 'recharts';
import { useData } from '../contexts/DataContext';
import { useThemeMode } from '../contexts/ThemeContext';

const formatCurrency = (v) => v >= 1000 ? `฿${(v / 1000).toFixed(1)}K` : `฿${v.toFixed(0)}`;

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <Paper sx={{ p: 1.5, borderRadius: 2, boxShadow: 3 }}>
      <Typography variant="caption" sx={{ fontWeight: 600 }}>{label}</Typography>
      {payload.map((entry, idx) => (
        <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mt: 0.5 }}>
          <Typography variant="caption" sx={{ color: entry.color }}>{entry.name}</Typography>
          <Typography variant="caption" sx={{ fontWeight: 700 }}>
            {typeof entry.value === 'number' && entry.value > 100 ? formatCurrency(entry.value) : entry.value?.toFixed?.(2) ?? entry.value}
          </Typography>
        </Box>
      ))}
    </Paper>
  );
};

function StatCard({ label, value, desc, color }) {
  return (
    <Box sx={{
      p: 2, borderRadius: 2, textAlign: 'center',
      bgcolor: `${color}08`, border: `1px solid ${color}20`,
    }}>
      <Typography variant="h5" sx={{ fontWeight: 800, color }}>{value}</Typography>
      <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.primary' }}>{label}</Typography>
      {desc && <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', fontSize: '0.6rem' }}>{desc}</Typography>}
    </Box>
  );
}

function AnalysisSummaryPage() {
  const { analytics, salesData } = useData();
  const { mode } = useThemeMode();

  if (!analytics) return null;

  const gridColor = mode === 'dark' ? '#334155' : '#e2e8f0';
  const textColor = mode === 'dark' ? '#94a3b8' : '#64748b';

  // Compute regression: y = a + bx (Quantity -> TotalPrice)
  const n = salesData.length;
  const sumX = salesData.reduce((s, d) => s + d.Quantity, 0);
  const sumY = salesData.reduce((s, d) => s + d.TotalPrice, 0);
  const sumXY = salesData.reduce((s, d) => s + d.Quantity * d.TotalPrice, 0);
  const sumX2 = salesData.reduce((s, d) => s + d.Quantity * d.Quantity, 0);
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  const meanY = sumY / n;
  const ssRes = salesData.reduce((s, d) => s + Math.pow(d.TotalPrice - (intercept + slope * d.Quantity), 2), 0);
  const ssTot = salesData.reduce((s, d) => s + Math.pow(d.TotalPrice - meanY, 2), 0);
  const rSquared = 1 - ssRes / ssTot;
  const r = Math.sqrt(Math.abs(rSquared)) * (slope >= 0 ? 1 : -1);

  // Regression line data
  const maxQty = Math.max(...salesData.map(d => d.Quantity));
  const regressionLine = Array.from({ length: maxQty + 1 }, (_, x) => ({
    quantity: x + 1,
    predicted: intercept + slope * (x + 1),
  }));

  // Scatter data for regression
  const scatterData = salesData.map(d => ({ quantity: d.Quantity, totalPrice: d.TotalPrice }));

  // Distribution histogram
  const histogramBins = (() => {
    const prices = salesData.map(d => d.TotalPrice);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const binCount = 8;
    const binSize = (max - min) / binCount;
    const bins = Array.from({ length: binCount }, (_, i) => ({
      range: `${formatCurrency(min + i * binSize)}`,
      count: 0,
      from: min + i * binSize,
      to: min + (i + 1) * binSize,
    }));
    prices.forEach(p => {
      const idx = Math.min(Math.floor((p - min) / binSize), binCount - 1);
      bins[idx].count++;
    });
    return bins;
  })();

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>Statistical Analytics</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Computed in real-time from {salesData.length} sales records
        </Typography>
      </Box>

      {/* Section 1: Descriptive Statistics */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <AssessmentIcon sx={{ color: 'primary.main' }} />
          <Typography variant="h5" sx={{ fontWeight: 700 }}>Descriptive Statistics</Typography>
        </Box>

        <Grid container spacing={2} sx={{ mb: 3 }}>
          {[
            { label: 'Mean', value: formatCurrency(analytics.avgOrderValue), desc: 'Average order value', color: '#6366f1' },
            { label: 'Median', value: formatCurrency(analytics.median), desc: '50th percentile', color: '#ec4899' },
            { label: 'Std Dev', value: formatCurrency(analytics.stdDev), desc: 'Price dispersion', color: '#f59e0b' },
            { label: 'Min', value: formatCurrency(analytics.minPrice), desc: 'Lowest order', color: '#10b981' },
            { label: 'Max', value: formatCurrency(analytics.maxPrice), desc: 'Highest order', color: '#ef4444' },
            { label: 'Count', value: analytics.totalOrders.toString(), desc: 'Total records', color: '#3b82f6' },
          ].map(stat => (
            <Grid item xs={6} sm={4} md={2} key={stat.label}>
              <StatCard {...stat} />
            </Grid>
          ))}
        </Grid>

        {/* Distribution Chart */}
        <Grid container spacing={2.5}>
          <Grid item xs={12} md={7}>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>Price Distribution</Typography>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={histogramBins}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="range" tick={{ fontSize: 10, fill: textColor }} angle={-20} textAnchor="end" height={50} />
                  <YAxis tick={{ fontSize: 12, fill: textColor }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Orders" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={30} />
                  <ReferenceLine y={salesData.length / 8} stroke="#ec4899" strokeDasharray="3 3" label={{ value: 'Avg', fill: '#ec4899', fontSize: 11 }} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Grid>
          <Grid item xs={12} md={5}>
            <Box sx={{ p: 2, bgcolor: mode === 'dark' ? 'rgba(99,102,241,0.08)' : '#eef2ff', borderRadius: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>Key Insights</Typography>
              <Stack spacing={1}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Chip label={analytics.avgOrderValue > analytics.median ? 'Right-skewed' : 'Left-skewed'} size="small"
                    color={analytics.avgOrderValue > analytics.median ? 'warning' : 'info'} sx={{ fontWeight: 600 }} />
                  <Typography variant="caption">Mean {analytics.avgOrderValue > analytics.median ? '>' : '<'} Median</Typography>
                </Box>
                <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
                  <strong>High Std Dev</strong> ({formatCurrency(analytics.stdDev)}) indicates significant variance in order values,
                  suggesting a mix of small and large orders.
                </Typography>
                <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
                  <strong>Average quantity:</strong> {(analytics.totalQuantity / analytics.totalOrders).toFixed(1)} items/order —
                  most customers buy 2-3 items.
                </Typography>
              </Stack>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      <Divider sx={{ my: 2 }} />

      {/* Section 2: Regression Analysis */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <TrendingUpIcon sx={{ color: 'primary.main' }} />
          <Typography variant="h5" sx={{ fontWeight: 700 }}>Regression Analysis</Typography>
        </Box>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
          Linear regression: Quantity (X) → TotalPrice (Y)
        </Typography>

        <Grid container spacing={2.5}>
          {/* Regression Stats */}
          <Grid item xs={12} md={4}>
            <Stack spacing={2}>
              <StatCard label="Multiple R" value={r.toFixed(3)} desc="Correlation coefficient" color="#6366f1" />
              <StatCard label="R²" value={rSquared.toFixed(3)} desc={`Explains ${(rSquared * 100).toFixed(1)}% variance`} color="#ec4899" />
              <Card sx={{
                bgcolor: mode === 'dark' ? 'rgba(16,185,129,0.08)' : '#ecfdf5',
                border: '1px solid',
                borderColor: mode === 'dark' ? 'rgba(16,185,129,0.2)' : '#a7f3d0',
              }}>
                <CardContent>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Equation</Typography>
                  <Box sx={{
                    p: 1.5, borderRadius: 1.5, bgcolor: 'background.paper',
                    fontFamily: 'monospace', fontSize: '0.85rem', textAlign: 'center', fontWeight: 700,
                  }}>
                    Y = {intercept.toFixed(2)} + {slope.toFixed(2)} × X
                  </Box>
                  <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'text.secondary' }}>
                    Each +1 unit → +{formatCurrency(slope)} revenue
                  </Typography>
                </CardContent>
              </Card>
            </Stack>
          </Grid>

          {/* Scatter + Regression Line */}
          <Grid item xs={12} md={8}>
            <ResponsiveContainer width="100%" height={320}>
              <ComposedChart>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="quantity" type="number" domain={[0, maxQty + 1]}
                  tick={{ fontSize: 12, fill: textColor }}
                  label={{ value: 'Quantity', position: 'insideBottom', offset: -5, style: { fontSize: 12, fill: textColor } }} />
                <YAxis tick={{ fontSize: 12, fill: textColor }} tickFormatter={formatCurrency} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Scatter name="Actual Data" data={scatterData} dataKey="totalPrice" fill="#6366f1" fillOpacity={0.6} />
                <Line name="Regression Line" data={regressionLine} dataKey="predicted"
                  type="linear" stroke="#ef4444" strokeWidth={2} dot={false} strokeDasharray="5 5" />
              </ComposedChart>
            </ResponsiveContainer>
          </Grid>
        </Grid>

        {/* Interpretation */}
        <Box sx={{ mt: 2, p: 2, bgcolor: mode === 'dark' ? 'rgba(236,72,153,0.08)' : '#fdf2f8', borderRadius: 2 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Interpretation</Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Chip label={`${r > 0 ? 'Positive' : 'Negative'} correlation`}
              color={r > 0 ? 'success' : 'error'} size="small" sx={{ fontWeight: 600 }} />
            <Chip label={`R² = ${(rSquared * 100).toFixed(1)}%`}
              color={rSquared > 0.5 ? 'success' : 'warning'} size="small" sx={{ fontWeight: 600 }} />
          </Stack>
          <Typography variant="body2" sx={{ mt: 1, lineHeight: 1.6 }}>
            Quantity explains {(rSquared * 100).toFixed(1)}% of revenue variance.
            Other factors (price, category) account for the remaining {(100 - rSquared * 100).toFixed(1)}%.
            <strong> Recommendation:</strong> Bundle promotions can increase quantity per order and boost revenue.
          </Typography>
        </Box>
      </Paper>

      <Divider sx={{ my: 2 }} />

      {/* Section 3: Moving Average */}
      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <ChartIcon sx={{ color: 'primary.main' }} />
          <Typography variant="h5" sx={{ fontWeight: 700 }}>Moving Average</Typography>
        </Box>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
          3-Period Moving Average smoothing daily revenue to identify trends
        </Typography>

        <ResponsiveContainer width="100%" height={320}>
          <ComposedChart data={analytics.dailyWithMA}>
            <defs>
              <linearGradient id="colorDaily" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: textColor }} angle={-30} textAnchor="end" height={60} />
            <YAxis tick={{ fontSize: 12, fill: textColor }} tickFormatter={formatCurrency} />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            <Area type="monotone" dataKey="revenue" name="Daily Revenue" stroke="#6366f1" fill="url(#colorDaily)" strokeWidth={1.5} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="ma" name="Moving Average" stroke="#ef4444" strokeWidth={2.5} dot={false} connectNulls />
          </ComposedChart>
        </ResponsiveContainer>

        {/* Trend Interpretation Table */}
        <Box sx={{ mt: 3 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>How to Read the Chart</Typography>
          <Grid container spacing={2}>
            {[
              { icon: '📈', pattern: 'MA Trending Up', meaning: 'Revenue is increasing', action: 'Increase stock, prepare for demand', color: '#10b981' },
              { icon: '📉', pattern: 'MA Trending Down', meaning: 'Revenue is declining', action: 'Launch promotions, increase marketing', color: '#ef4444' },
              { icon: '➡️', pattern: 'MA Flat', meaning: 'Revenue is stable', action: 'Maintain current strategy', color: '#64748b' },
            ].map((row) => (
              <Grid item xs={12} md={4} key={row.pattern}>
                <Box sx={{ p: 2, borderRadius: 2, border: `1px solid ${row.color}30`, bgcolor: `${row.color}08` }}>
                  <Typography sx={{ fontSize: '1.2rem', mb: 0.5 }}>{row.icon}</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: row.color }}>{row.pattern}</Typography>
                  <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', mt: 0.5 }}>
                    {row.meaning} → {row.action}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Box>
      </Paper>
    </Box>
  );
}

export default AnalysisSummaryPage;