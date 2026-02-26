import React, { useState, useMemo, useRef, useCallback } from 'react';
import {
  Box, Paper, Typography, Button, TextField, MenuItem,
  Dialog, DialogTitle, DialogContent, DialogActions,
  IconButton, Chip, Stack, Alert,
  Tooltip, Badge, Fade,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  FileDownload as DownloadIcon,
  FileUpload as UploadIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  DeleteSweep as BulkDeleteIcon,
  Close as CloseIcon,
  Check as CheckIcon,
} from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import Papa from 'papaparse';
import { useData } from '../contexts/DataContext';
import { useThemeMode } from '../contexts/ThemeContext';

function DataManagementPage() {
  const { salesData, addSale, editSale, deleteSale, bulkDelete, importData, addNotification, loading, dbMode, REGIONS, CATEGORIES } = useData();
  const { mode } = useThemeMode();

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRegion, setFilterRegion] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Dialogs
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openBulkDeleteDialog, setOpenBulkDeleteDialog] = useState(false);

  // Form & Selection
  const [formData, setFormData] = useState({});
  const [selectedRow, setSelectedRow] = useState(null);
  const [selectedRows, setSelectedRows] = useState([]);

  // Import
  const fileInputRef = useRef(null);

  // Count active filters
  const activeFilters = [
    filterRegion !== 'All',
    filterCategory !== 'All',
    dateFrom !== '',
    dateTo !== '',
    searchQuery !== '',
  ].filter(Boolean).length;

  // Filtered data
  const filteredData = useMemo(() => {
    let data = [...salesData];
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      data = data.filter(r =>
        r.CustomerName.toLowerCase().includes(q) ||
        r.ProductName.toLowerCase().includes(q) ||
        r.OrderID.toLowerCase().includes(q)
      );
    }
    if (filterRegion !== 'All') data = data.filter(r => r.Region === filterRegion);
    if (filterCategory !== 'All') data = data.filter(r => r.Category === filterCategory);
    if (dateFrom) data = data.filter(r => r.OrderDate >= dateFrom);
    if (dateTo) data = data.filter(r => r.OrderDate <= dateTo);
    return data;
  }, [salesData, searchQuery, filterRegion, filterCategory, dateFrom, dateTo]);

  // Export CSV
  const handleExportCSV = useCallback(() => {
    const csv = Papa.unparse(filteredData);
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `sales_export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    addNotification('success', `Exported ${filteredData.length} records to CSV`);
  }, [filteredData, addNotification]);

  // Import CSV
  const handleFileImport = useCallback((event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.name.endsWith('.csv')) {
      addNotification('error', 'Please select a CSV file');
      return;
    }
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const required = ['OrderDate', 'CustomerName', 'Region', 'ProductName', 'Category', 'Quantity', 'UnitPrice'];
          const cols = Object.keys(results.data[0] || {});
          const missing = required.filter(c => !cols.includes(c));
          if (missing.length > 0) {
            addNotification('error', `Missing columns: ${missing.join(', ')}`);
            return;
          }
          const newData = results.data.map((row, idx) => {
            const qty = parseInt(row.Quantity) || 1;
            const price = parseFloat(row.UnitPrice) || 0;
            return {
              OrderID: row.OrderID || `ORD${String(salesData.length + idx + 1).padStart(5, '0')}`,
              OrderDate: row.OrderDate || new Date().toISOString().split('T')[0],
              CustomerID: row.CustomerID || `CUST${String(salesData.length + idx + 1).padStart(4, '0')}`,
              CustomerName: row.CustomerName || 'Unknown',
              Region: REGIONS.includes(row.Region) ? row.Region : 'Central',
              ProductID: row.ProductID || `PROD${String(idx + 1).padStart(3, '0')}`,
              ProductName: row.ProductName || 'Unknown Product',
              Category: CATEGORIES.includes(row.Category) ? row.Category : 'Electronics',
              Quantity: qty,
              UnitPrice: price,
              TotalPrice: qty * price,
            };
          });
          await importData(newData);
        } catch (err) {
          addNotification('error', `Import error: ${err.message}`);
        }
      },
      error: (err) => addNotification('error', `CSV parse error: ${err.message}`),
    });
    event.target.value = '';
  }, [salesData, addNotification, importData, REGIONS, CATEGORIES]);

  // Add Sale
  const handleOpenAdd = () => {
    setFormData({
      OrderID: `ORD${String(salesData.length + 1).padStart(5, '0')}`,
      OrderDate: new Date().toISOString().split('T')[0],
      CustomerID: '', CustomerName: '',
      Region: 'Central', ProductID: '', ProductName: '',
      Category: 'Electronics', Quantity: 1, UnitPrice: 0,
    });
    setOpenAddDialog(true);
  };

  const handleAddSubmit = async () => {
    const sale = {
      ...formData,
      Quantity: parseInt(formData.Quantity),
      UnitPrice: parseFloat(formData.UnitPrice),
      TotalPrice: parseInt(formData.Quantity) * parseFloat(formData.UnitPrice),
    };
    await addSale(sale);
    setOpenAddDialog(false);
  };

  // Edit Sale
  const handleEditSubmit = async () => {
    const updated = {
      ...formData,
      Quantity: parseInt(formData.Quantity),
      UnitPrice: parseFloat(formData.UnitPrice),
      TotalPrice: parseInt(formData.Quantity) * parseFloat(formData.UnitPrice),
    };
    await editSale(updated);
    setOpenEditDialog(false);
  };

  // Delete Sale
  const handleDeleteConfirm = async () => {
    await deleteSale(selectedRow.OrderID);
    setOpenDeleteDialog(false);
  };

  // Bulk Delete
  const handleBulkDeleteConfirm = async () => {
    await bulkDelete(selectedRows);
    setSelectedRows([]);
    setOpenBulkDeleteDialog(false);
  };

  // Clear Filters
  const clearFilters = () => {
    setSearchQuery('');
    setFilterRegion('All');
    setFilterCategory('All');
    setDateFrom('');
    setDateTo('');
  };

  const handleFormChange = (field, value) => setFormData({ ...formData, [field]: value });

  // DataGrid Columns
  const columns = [
    {
      field: 'OrderID', headerName: 'Order ID', width: 110, renderCell: (p) => (
        <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace', fontSize: '0.8rem' }}>{p.value}</Typography>
      )
    },
    { field: 'OrderDate', headerName: 'Date', width: 110 },
    {
      field: 'CustomerName', headerName: 'Customer', width: 150,
      renderCell: (p) => <Typography variant="body2" sx={{ fontWeight: 500 }}>{p.value}</Typography>
    },
    {
      field: 'Region', headerName: 'Region', width: 100,
      renderCell: (p) => {
        const colors = { North: '#3b82f6', South: '#ef4444', East: '#10b981', West: '#f59e0b', Central: '#8b5cf6' };
        return <Chip label={p.value} size="small" sx={{ fontWeight: 600, fontSize: '0.7rem', height: 24, bgcolor: `${colors[p.value]}15`, color: colors[p.value], border: `1px solid ${colors[p.value]}30` }} />;
      }
    },
    { field: 'ProductName', headerName: 'Product', width: 180 },
    {
      field: 'Category', headerName: 'Category', width: 120,
      renderCell: (p) => <Chip label={p.value} size="small" variant="outlined" sx={{ fontSize: '0.7rem', height: 24 }} />
    },
    { field: 'Quantity', headerName: 'Qty', width: 70, type: 'number' },
    {
      field: 'UnitPrice', headerName: 'Unit Price', width: 110, type: 'number',
      renderCell: (p) => <Typography variant="body2" sx={{ fontWeight: 500 }}>฿{p.value?.toFixed(2)}</Typography>
    },
    {
      field: 'TotalPrice', headerName: 'Total', width: 120, type: 'number',
      renderCell: (p) => <Typography variant="body2" sx={{ fontWeight: 700, color: 'primary.main' }}>฿{p.value?.toFixed(2)}</Typography>
    },
    {
      field: 'actions', headerName: 'Actions', width: 100, sortable: false,
      renderCell: (params) => (
        <Stack direction="row" spacing={0.5}>
          <Tooltip title="Edit">
            <IconButton size="small" onClick={() => { setSelectedRow(params.row); setFormData(params.row); setOpenEditDialog(true); }}>
              <EditIcon fontSize="small" sx={{ color: 'primary.main' }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton size="small" onClick={() => { setSelectedRow(params.row); setOpenDeleteDialog(true); }}>
              <DeleteIcon fontSize="small" sx={{ color: 'error.main' }} />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  // Form dialog content
  const FormFields = () => (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mt: 2 }}>
      <TextField label="Order ID" value={formData.OrderID || ''} disabled size="small" />
      <TextField label="Order Date" type="date" value={formData.OrderDate || ''} onChange={(e) => handleFormChange('OrderDate', e.target.value)} InputLabelProps={{ shrink: true }} size="small" />
      <TextField label="Customer ID" value={formData.CustomerID || ''} onChange={(e) => handleFormChange('CustomerID', e.target.value)} size="small" />
      <TextField label="Customer Name" value={formData.CustomerName || ''} onChange={(e) => handleFormChange('CustomerName', e.target.value)} required size="small" />
      <TextField select label="Region" value={formData.Region || 'Central'} onChange={(e) => handleFormChange('Region', e.target.value)} size="small">
        {REGIONS.map(r => <MenuItem key={r} value={r}>{r}</MenuItem>)}
      </TextField>
      <TextField label="Product ID" value={formData.ProductID || ''} onChange={(e) => handleFormChange('ProductID', e.target.value)} size="small" />
      <TextField label="Product Name" value={formData.ProductName || ''} onChange={(e) => handleFormChange('ProductName', e.target.value)} required size="small" />
      <TextField select label="Category" value={formData.Category || 'Electronics'} onChange={(e) => handleFormChange('Category', e.target.value)} size="small">
        {CATEGORIES.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
      </TextField>
      <TextField label="Quantity" type="number" value={formData.Quantity || ''} onChange={(e) => handleFormChange('Quantity', e.target.value)} required size="small" inputProps={{ min: 1 }} />
      <TextField label="Unit Price (฿)" type="number" value={formData.UnitPrice || ''} onChange={(e) => handleFormChange('UnitPrice', e.target.value)} required size="small" inputProps={{ min: 0 }} />
    </Box>
  );

  const totalPrice = ((formData.Quantity || 0) * (formData.UnitPrice || 0)).toFixed(2);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <Box sx={{ textAlign: 'center' }}>
          <Box sx={{ width: 40, height: 40, border: '3px solid', borderColor: 'primary.main', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', mx: 'auto', mb: 2, '@keyframes spin': { to: { transform: 'rotate(360deg)' } } }} />
          <Typography variant="body2" color="text.secondary">Loading data from database...</Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>Data Management</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Full CRUD operations with search, filter, import & export
          </Typography>
        </Box>
        <Chip
          size="small"
          label={dbMode === 'supabase' ? '● Supabase Connected' : '● Local Mode'}
          sx={{
            fontWeight: 600,
            fontSize: '0.7rem',
            bgcolor: dbMode === 'supabase' ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)',
            color: dbMode === 'supabase' ? 'success.main' : 'warning.main',
            border: `1px solid ${dbMode === 'supabase' ? 'rgba(16,185,129,0.3)' : 'rgba(245,158,11,0.3)'}`,
          }}
        />
      </Box>

      {/* Toolbar */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
          {/* Search */}
          <TextField
            placeholder="Search orders, customers, products..."
            variant="outlined"
            size="small"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={{ flex: 1, minWidth: 250 }}
            InputProps={{
              startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary', fontSize: 20 }} />,
              endAdornment: searchQuery && (
                <IconButton size="small" onClick={() => setSearchQuery('')}>
                  <CloseIcon sx={{ fontSize: 16 }} />
                </IconButton>
              ),
            }}
          />

          {/* Filter Toggle */}
          <Tooltip title="Toggle Filters">
            <IconButton onClick={() => setShowFilters(!showFilters)} sx={{
              bgcolor: showFilters ? 'primary.main' : 'action.hover',
              color: showFilters ? 'white' : 'text.secondary',
              '&:hover': { bgcolor: showFilters ? 'primary.dark' : 'action.selected' },
            }}>
              <Badge badgeContent={activeFilters} color="error" max={9}>
                <FilterIcon />
              </Badge>
            </IconButton>
          </Tooltip>

          {/* Actions */}
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenAdd} size="small">
            Add Sale
          </Button>
          <Button variant="outlined" startIcon={<UploadIcon />} onClick={() => fileInputRef.current.click()} size="small" color="secondary">
            Import
          </Button>
          <input ref={fileInputRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleFileImport} />
          <Button variant="outlined" startIcon={<DownloadIcon />} onClick={handleExportCSV} size="small">
            Export
          </Button>
          {selectedRows.length > 0 && (
            <Fade in>
              <Button
                variant="contained" color="error" size="small"
                startIcon={<BulkDeleteIcon />}
                onClick={() => setOpenBulkDeleteDialog(true)}
              >
                Delete ({selectedRows.length})
              </Button>
            </Fade>
          )}
        </Stack>

        {/* Advanced Filters */}
        {showFilters && (
          <Fade in>
            <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
              <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
                <TextField select label="Region" value={filterRegion} onChange={(e) => setFilterRegion(e.target.value)} size="small" sx={{ minWidth: 130 }}>
                  <MenuItem value="All">All Regions</MenuItem>
                  {REGIONS.map(r => <MenuItem key={r} value={r}>{r}</MenuItem>)}
                </TextField>
                <TextField select label="Category" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} size="small" sx={{ minWidth: 130 }}>
                  <MenuItem value="All">All Categories</MenuItem>
                  {CATEGORIES.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                </TextField>
                <TextField label="From" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} size="small" InputLabelProps={{ shrink: true }} sx={{ minWidth: 140 }} />
                <TextField label="To" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} size="small" InputLabelProps={{ shrink: true }} sx={{ minWidth: 140 }} />
                {activeFilters > 0 && (
                  <Button size="small" onClick={clearFilters} startIcon={<CloseIcon />}>
                    Clear All
                  </Button>
                )}
              </Stack>
            </Box>
          </Fade>
        )}

        {/* Status Bar */}
        <Box sx={{ mt: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            Showing <strong>{filteredData.length}</strong> of <strong>{salesData.length}</strong> records
            {activeFilters > 0 && ` • ${activeFilters} filter${activeFilters > 1 ? 's' : ''} active`}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            Total: <strong style={{ color: '#6366f1' }}>
              ฿{filteredData.reduce((s, r) => s + r.TotalPrice, 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </strong>
          </Typography>
        </Box>
      </Paper>

      {/* Data Grid */}
      <Paper sx={{ height: 560, width: '100%' }}>
        <DataGrid
          rows={filteredData}
          columns={columns}
          pageSize={10}
          rowsPerPageOptions={[10, 25, 50, 100]}
          getRowId={(row) => row.OrderID}
          checkboxSelection
          disableSelectionOnClick
          onSelectionModelChange={(ids) => setSelectedRows(ids)}
          selectionModel={selectedRows}
          sx={{
            border: 'none',
            '& .MuiDataGrid-columnHeaders': {
              bgcolor: mode === 'dark' ? 'rgba(255,255,255,0.04)' : '#f8fafc',
              borderBottom: '2px solid',
              borderColor: 'divider',
            },
            '& .MuiDataGrid-row:hover': {
              bgcolor: mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(99,102,241,0.04)',
            },
            '& .MuiDataGrid-cell': { borderColor: 'divider' },
          }}
        />
      </Paper>

      {/* Add Dialog */}
      <Dialog open={openAddDialog} onClose={() => setOpenAddDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Add New Sale
          <IconButton onClick={() => setOpenAddDialog(false)}><CloseIcon /></IconButton>
        </DialogTitle>
        <DialogContent>
          <FormFields />
          <Box sx={{ mt: 2, p: 2, borderRadius: 2, bgcolor: 'primary.main', color: 'white', textAlign: 'center' }}>
            <Typography variant="caption">Total Price</Typography>
            <Typography variant="h4" sx={{ fontWeight: 800 }}>฿{totalPrice}</Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenAddDialog(false)}>Cancel</Button>
          <Button onClick={handleAddSubmit} variant="contained" startIcon={<CheckIcon />}>Add Sale</Button>
        </DialogActions>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={openEditDialog} onClose={() => setOpenEditDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Edit Sale: {formData.OrderID}
          <IconButton onClick={() => setOpenEditDialog(false)}><CloseIcon /></IconButton>
        </DialogTitle>
        <DialogContent>
          <FormFields />
          <Box sx={{ mt: 2, p: 2, borderRadius: 2, bgcolor: 'primary.main', color: 'white', textAlign: 'center' }}>
            <Typography variant="caption">Updated Total Price</Typography>
            <Typography variant="h4" sx={{ fontWeight: 800 }}>฿{totalPrice}</Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenEditDialog(false)}>Cancel</Button>
          <Button onClick={handleEditSubmit} variant="contained" startIcon={<CheckIcon />}>Save Changes</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={openDeleteDialog} onClose={() => setOpenDeleteDialog(false)}>
        <DialogTitle sx={{ fontWeight: 700 }}>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>Are you sure you want to delete this order?</Typography>
          {selectedRow && (
            <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
              <Typography variant="body2"><strong>Order:</strong> {selectedRow.OrderID}</Typography>
              <Typography variant="body2"><strong>Customer:</strong> {selectedRow.CustomerName}</Typography>
              <Typography variant="body2"><strong>Product:</strong> {selectedRow.ProductName}</Typography>
              <Typography variant="body2"><strong>Total:</strong> ฿{selectedRow.TotalPrice?.toFixed(2)}</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
          <Button onClick={handleDeleteConfirm} variant="contained" color="error" startIcon={<DeleteIcon />}>Delete</Button>
        </DialogActions>
      </Dialog>

      {/* Bulk Delete Dialog */}
      <Dialog open={openBulkDeleteDialog} onClose={() => setOpenBulkDeleteDialog(false)}>
        <DialogTitle sx={{ fontWeight: 700, color: 'error.main' }}>Bulk Delete</DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            This action cannot be undone.
          </Alert>
          <Typography variant="body2">
            You are about to delete <strong>{selectedRows.length}</strong> selected orders. Continue?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenBulkDeleteDialog(false)}>Cancel</Button>
          <Button onClick={handleBulkDeleteConfirm} variant="contained" color="error" startIcon={<BulkDeleteIcon />}>
            Delete {selectedRows.length} Orders
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default DataManagementPage;