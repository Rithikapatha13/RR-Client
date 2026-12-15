import React, { useState, useRef } from 'react';
import {
  PackagePlus,
  Plus,
  Trash2,
  Sparkles,
  CheckCircle2,
  Zap,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { formatCurrency } from '../utils';

export default function StockInView({ db, onStockIn, onBulkImport, notify }) {
  const cur = db.storeInfo?.currency || '₹';
  const fileInputRef = useRef(null);
  const [supplier, setSupplier] = useState('');
  const [invoiceRef, setInvoiceRef] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [recordAsExpense, setRecordAsExpense] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Each row can be mode: 'existing' or 'new'
  const [rows, setRows] = useState([
    {
      key: Date.now(),
      mode: 'existing',
      itemId: db.items[0]?.id || '',
      name: '',
      category: db.categories[0] || 'Earrings',
      qtyAdded: 10,
      costPrice: db.items[0]?.costPrice || 0,
      sellPrice: db.items[0]?.sellPrice || 0,
      minStock: 5,
      unit: 'pcs',
    },
  ]);

  const addRow = (mode = 'existing') => {
    const first = db.items[0];
    setRows((prev) => [
      ...prev,
      {
        key: Date.now() + Math.random(),
        mode,
        itemId: mode === 'existing' ? first?.id || '' : '',
        name: '',
        category: db.categories[0] || 'Earrings',
        qtyAdded: 10,
        costPrice: mode === 'existing' ? first?.costPrice || 0 : '',
        sellPrice: mode === 'existing' ? first?.sellPrice || 0 : '',
        minStock: 5,
        unit: 'pcs',
      },
    ]);
  };

  const loadLowStockItems = () => {
    const low = db.items.filter((i) => i.stock <= i.minStock);
    if (low.length === 0) {
      notify('No low-stock items to load!', 'info');
      return;
    }
    setRows(
      low.map((item) => ({
        key: `${item.id}-${Math.random()}`,
        mode: 'existing',
        itemId: item.id,
        name: item.name,
        category: item.category,
        qtyAdded: Math.max(5, item.minStock * 2 - item.stock),
        costPrice: item.costPrice,
        sellPrice: item.sellPrice,
        minStock: item.minStock,
        unit: item.unit,
      }))
    );
    notify(`Loaded ${low.length} low-stock item${low.length > 1 ? 's' : ''} for quick restock`);
  };

  const updateRow = (key, patch) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.key !== key) return r;
        const updated = { ...r, ...patch };
        if (patch.itemId && updated.mode === 'existing') {
          const found = db.items.find((i) => i.id === patch.itemId);
          if (found) {
            updated.costPrice = found.costPrice;
            updated.sellPrice = found.sellPrice;
          }
        }
        return updated;
      })
    );
  };

  const removeRow = (key) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.key !== key) : prev));
  };

  const totalCost = rows.reduce(
    (sum, r) => sum + (Number(r.qtyAdded) || 0) * (Number(r.costPrice) || 0),
    0
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    const entries = rows
      .filter((r) => Number(r.qtyAdded) > 0)
      .map((r) =>
        r.mode === 'existing'
          ? {
              itemId: r.itemId,
              qtyAdded: Number(r.qtyAdded),
              costPrice: Number(r.costPrice) || 0,
              sellPrice: Number(r.sellPrice) || 0,
            }
          : {
              name: r.name,
              category: r.category,
              qtyAdded: Number(r.qtyAdded),
              costPrice: Number(r.costPrice) || 0,
              sellPrice: Number(r.sellPrice) || 0,
              minStock: Number(r.minStock) || 5,
              unit: r.unit || 'pcs',
            }
      );

    if (entries.length === 0) {
      notify('Enter valid quantities for at least one item', 'error');
      return;
    }

    for (const entry of entries) {
      if (!entry.itemId && !entry.name?.trim()) {
        notify('Please enter a name for all new items', 'error');
        return;
      }
    }

    setSubmitting(true);
    try {
      await onStockIn({
        supplier,
        invoiceRef,
        notes,
        paymentMode,
        recordAsExpense,
        entries,
      });
      setSupplier('');
      setInvoiceRef('');
      setNotes('');
      setRows([
        {
          key: Date.now(),
          mode: 'existing',
          itemId: db.items[0]?.id || '',
          name: '',
          category: db.categories[0] || 'Earrings',
          qtyAdded: 10,
          costPrice: db.items[0]?.costPrice || 0,
          sellPrice: db.items[0]?.sellPrice || 0,
          minStock: 5,
          unit: 'pcs',
        },
      ]);
    } finally {
      setSubmitting(false);
    }
  };

  const downloadExcelTemplate = () => {
    const sampleRows = [
      {
        'Item Name': 'Gold Plated Jhumka',
        Category: 'Earrings',
        'Buy Price': 120,
        'Sell Price': 250,
        'Stock Qty': 20,
        'Min Stock Alert': 5,
        Supplier: 'Sri Lakshmi Jewels',
        Unit: 'pair',
      },
      {
        'Item Name': 'A4 Ruled Notebook',
        Category: 'Stationery',
        'Buy Price': 35,
        'Sell Price': 60,
        'Stock Qty': 50,
        'Min Stock Alert': 10,
        Supplier: 'City Paper Mart',
        Unit: 'pcs',
      },
      {
        'Item Name': 'Cotton Sanitary Pads (XL Pack)',
        Category: 'Sanitary',
        'Buy Price': 85,
        'Sell Price': 120,
        'Stock Qty': 30,
        'Min Stock Alert': 8,
        Supplier: 'Care Distributors',
        Unit: 'box',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Stock Template');
    XLSX.writeFile(wb, 'RR-FASHIONS-Stock-Template.xlsx');
    notify?.('Excel template downloaded! Fill your bought stock and upload it back.');
  };

  const handleExcelUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

      const getVal = (row, keys) => {
        for (const k of Object.keys(row)) {
          const clean = k.trim().toLowerCase();
          if (keys.includes(clean)) return row[k];
        }
        return '';
      };

      const parsed = rawRows
        .map((row) => ({
          name: getVal(row, ['item name', 'name', 'item', 'product', 'product name']),
          category: getVal(row, ['category', 'type', 'section']) || 'General',
          costPrice: getVal(row, ['buy price', 'cost price', 'cost', 'purchase price']),
          sellPrice: getVal(row, ['sell price', 'selling price', 'price', 'mrp', 'rate']),
          stock: getVal(row, ['stock qty', 'stock', 'qty', 'quantity']),
          minStock: getVal(row, ['min stock alert', 'min stock', 'reorder level', 'min']),
          supplier: getVal(row, ['supplier', 'vendor', 'wholesaler']),
          unit: getVal(row, ['unit', 'uom']) || 'pcs',
        }))
        .filter((r) => String(r.name || '').trim() !== '');

      if (parsed.length === 0) {
        notify?.('No valid item rows found. Please use the Excel template.', 'error');
        return;
      }

      await onBulkImport(parsed);
    } catch (err) {
      notify?.(err.message || 'Could not read Excel file', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-[#2A1F24]">
            Quick Stock-In (Add Bought Stock)
          </h1>
          <p className="text-sm text-[#7A6B70] mt-0.5">
            Add newly bought stock manually below or upload an Excel sheet — no barcode required.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleExcelUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={downloadExcelTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#2A1F24] border border-[#E5D5D0] text-xs font-medium whitespace-nowrap hover:bg-[#FAF7F5] transition cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            Excel Template
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap hover:bg-emerald-800 transition cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Upload Excel
          </button>
          <button
            type="button"
            onClick={loadLowStockItems}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium whitespace-nowrap hover:bg-amber-100 transition cursor-pointer"
          >
            <Zap className="w-4 h-4" />
            Load Low-Stock
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Supplier & Purchase Info */}
        <div className="bg-white rounded-2xl p-5 border border-[#EFE6E2] shadow-2xs grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-medium text-[#7A6B70]">Supplier / Wholesaler</label>
            <input
              type="text"
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              placeholder="e.g. Sri Lakshmi Jewels"
              className="w-full mt-1 px-3.5 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#7A6B70]">Purchase Bill / Ref No.</label>
            <input
              type="text"
              value={invoiceRef}
              onChange={(e) => setInvoiceRef(e.target.value)}
              placeholder="e.g. PUR-204"
              className="w-full mt-1 px-3.5 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#7A6B70]">Notes (optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Wedding season stock"
              className="w-full mt-1 px-3.5 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
            />
          </div>
        </div>

        {/* Stock Entry Rows */}
        <div className="bg-white rounded-2xl border border-[#EFE6E2] shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EFE6E2] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#7A2E4D]" />
              <h2 className="font-semibold text-[#2A1F24]">Items Bought</h2>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => addRow('existing')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF2F5] text-[#7A2E4D] text-xs font-semibold hover:bg-[#F3E2E9] transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Restock Existing Item
              </button>
              <button
                type="button"
                onClick={() => addRow('new')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7A2E4D] text-white text-xs font-semibold hover:bg-[#62223C] transition cursor-pointer"
              >
                <PackagePlus className="w-3.5 h-3.5" />
                Add Brand-New Item
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#F5EFEA] p-4 space-y-4">
            {rows.map((row, idx) => (
              <div
                key={row.key}
                className="pt-3 first:pt-0 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
              >
                {row.mode === 'existing' ? (
                  <div className="md:col-span-5">
                    <label className="text-[11px] font-medium text-[#7A6B70]">
                      #{idx + 1} Select Existing Item
                    </label>
                    <select
                      value={row.itemId}
                      onChange={(e) => updateRow(row.key, { itemId: e.target.value })}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
                    >
                      {db.items.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} ({item.category}) — {item.stock} in stock
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <>
                    <div className="md:col-span-3">
                      <label className="text-[11px] font-medium text-[#7A2E4D]">
                        #{idx + 1} New Item Name
                      </label>
                      <input
                        type="text"
                        required
                        value={row.name}
                        onChange={(e) => updateRow(row.key, { name: e.target.value })}
                        placeholder="e.g. Bridal Jhumka"
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#7A2E4D]/40 text-sm focus:outline-none focus:border-[#7A2E4D]"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-[11px] font-medium text-[#7A6B70]">Category</label>
                      <select
                        value={row.category}
                        onChange={(e) => updateRow(row.key, { category: e.target.value })}
                        className="w-full mt-1 px-2.5 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
                      >
                        {db.categories.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <div className="md:col-span-2">
                  <label className="text-[11px] font-medium text-[#7A6B70]">Qty Bought</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={row.qtyAdded}
                    onChange={(e) => updateRow(row.key, { qtyAdded: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm font-semibold focus:outline-none focus:border-[#7A2E4D]"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-[11px] font-medium text-[#7A6B70]">
                    Buy Price ({cur})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={row.costPrice}
                    onChange={(e) => updateRow(row.key, { costPrice: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-[11px] font-medium text-[#7A6B70]">
                    Sell Price ({cur})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={row.sellPrice}
                    onChange={(e) => updateRow(row.key, { sellPrice: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
                  />
                </div>

                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeRow(row.key)}
                    className="p-2.5 rounded-xl text-[#8A7A80] hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                    title="Remove row"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Footer Summary & Submit */}
          <div className="px-5 py-4 bg-[#FAF7F5] border-t border-[#EFE6E2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2A1F24] cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordAsExpense}
                  onChange={(e) => setRecordAsExpense(e.target.checked)}
                  className="accent-[#7A2E4D] w-4 h-4 rounded"
                />
                Automatically record purchase in Accounts
              </label>
              {recordAsExpense && (
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#EFE6E2] text-xs"
                >
                  <option value="UPI">Paid via UPI</option>
                  <option value="Cash">Paid via Cash</option>
                  <option value="Bank Transfer">Paid via Bank Transfer</option>
                </select>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-[11px] text-[#7A6B70]">Total Purchase Cost</p>
                <p className="text-lg font-bold text-[#7A2E4D]">
                  {formatCurrency(totalCost, cur)}
                </p>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7A2E4D] text-white text-sm font-semibold shadow-xs hover:bg-[#62223C] disabled:opacity-50 transition cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? 'Saving Stock...' : 'Save Stock-In'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
