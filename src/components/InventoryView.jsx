import React, { useState, useMemo, useRef } from 'react';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  FileSpreadsheet,
  Upload,
  Download,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { formatCurrency, getCategoryBadgeClass } from '../utils';

const EMPTY_FORM = {
  name: '',
  sku: '',
  category: 'Earrings',
  costPrice: '',
  sellPrice: '',
  stock: '',
  minStock: '5',
  supplier: '',
  unit: 'pcs',
};

export default function InventoryView({
  db,
  onCreateItem,
  onUpdateItem,
  onDeleteItem,
  onBulkImport,
  notify,
}) {
  const cur = db.storeInfo?.currency || '₹';
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const fileInputRef = useRef(null);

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
    notify?.('Excel template downloaded! Fill your items and upload it back.');
  };

  const exportInventoryExcel = () => {
    const rows = db.items.map((i) => ({
      'Item Name': i.name,
      Category: i.category,
      'Buy Price': i.costPrice,
      'Sell Price': i.sellPrice,
      'Stock Qty': i.stock,
      'Min Stock Alert': i.minStock,
      Supplier: i.supplier || '',
      Unit: i.unit || 'pcs',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Inventory');
    XLSX.writeFile(wb, `RR-FASHIONS-Inventory-${new Date().toISOString().slice(0, 10)}.xlsx`);
    notify?.('Inventory exported to Excel!');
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.items.filter((item) => {
      const matchCat = category === 'All' || item.category === category;
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        (item.supplier || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [db.items, search, category]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, category: db.categories[0] || 'Earrings' });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      sku: item.sku,
      category: item.category,
      costPrice: String(item.costPrice),
      sellPrice: String(item.sellPrice),
      stock: String(item.stock),
      minStock: String(item.minStock),
      supplier: item.supplier || '',
      unit: item.unit || 'pcs',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (editingId) {
      await onUpdateItem(editingId, form);
    } else {
      await onCreateItem(form);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-[#2A1F24]">
            Inventory & Stock Catalog
          </h1>
          <p className="text-sm text-[#7A6B70]">
            Add items one-by-one or upload in bulk via Excel — no barcode numbers required.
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
            onClick={exportInventoryExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#2A1F24] border border-[#E5D5D0] text-xs font-medium whitespace-nowrap hover:bg-[#FAF7F5] transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#7A2E4D]" />
            Export Excel
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7A2E4D] text-white text-xs font-semibold whitespace-nowrap shadow-xs hover:bg-[#62223C] transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Item
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8A7A80] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by item name, SKU, or supplier..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#E5D5D0] text-sm focus:outline-none focus:border-[#7A2E4D]"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-white border border-[#E5D5D0] text-sm focus:outline-none focus:border-[#7A2E4D]"
        >
          <option value="All">All Categories ({db.items.length})</option>
          {db.categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#EFE6E2] shadow-2xs overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#FAF7F5] border-b border-[#EFE6E2] text-xs text-[#7A6B70] uppercase">
            <tr>
              <th className="px-5 py-3.5 font-medium">Item</th>
              <th className="px-4 py-3.5 font-medium">Category</th>
              <th className="px-4 py-3.5 font-medium text-right">Buy Price</th>
              <th className="px-4 py-3.5 font-medium text-right">Sell Price</th>
              <th className="px-4 py-3.5 font-medium text-center">Stock</th>
              <th className="px-4 py-3.5 font-medium">Supplier</th>
              <th className="px-4 py-3.5 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5EFEA]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-[#7A6B70]">
                  No items found.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const isLow = item.stock <= item.minStock;
                return (
                  <tr key={item.id} className="hover:bg-[#FAF7F5]/60">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#2A1F24]">{item.name}</p>
                      <p className="text-xs text-[#8A7A80] font-mono">{item.sku}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-full border font-medium ${getCategoryBadgeClass(
                          item.category
                        )}`}
                      >
                        {item.category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right text-[#6B5B60]">
                      {formatCurrency(item.costPrice, cur)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-[#2A1F24]">
                      {formatCurrency(item.sellPrice, cur)}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold ${
                          item.stock === 0
                            ? 'bg-red-100 text-red-700'
                            : isLow
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {item.stock} {item.unit}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#6B5B60]">
                      {item.supplier || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openEdit(item)}
                          className="p-1.5 rounded-lg text-[#6B5B60] hover:bg-[#EFE6E2] cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Delete "${item.name}"?`)) {
                              onDeleteItem(item.id);
                            }
                          }}
                          className="p-1.5 rounded-lg text-[#8A7A80] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Item Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl shadow-xl max-w-lg w-full border border-[#EFE6E2] overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#FAF7F5] border-b border-[#EFE6E2] flex items-center justify-between">
              <h2 className="font-semibold text-[#2A1F24]">
                {editingId ? 'Edit Item' : 'Add New Fancy Store Item'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-[#7A6B70] hover:bg-[#EFE6E2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#7A6B70]">Item Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Gold Plated Jhumka Earrings"
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
                >
                  {db.categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">SKU (auto if blank)</label>
                <input
                  type="text"
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  placeholder="EAR-003"
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">
                  Purchase / Cost Price ({cur})
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.costPrice}
                  onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">
                  Selling Price ({cur})
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.sellPrice}
                  onChange={(e) => setForm({ ...form, sellPrice: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">Current Stock</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">
                  Min Stock Alert Level
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.minStock}
                  onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">Supplier Name</label>
                <input
                  type="text"
                  value={form.supplier}
                  onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                  placeholder="e.g. Sri Lakshmi Jewels"
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">Unit</label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
                >
                  <option value="pcs">pcs</option>
                  <option value="pair">pair</option>
                  <option value="set">set</option>
                  <option value="box">box</option>
                  <option value="dozen">dozen</option>
                </select>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-[#FAF7F5] border-t border-[#EFE6E2] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm text-[#6B5B60] hover:bg-[#EFE6E2] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#7A2E4D] text-white text-sm font-semibold hover:bg-[#62223C] cursor-pointer"
              >
                {editingId ? 'Save Changes' : 'Add Item'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
