import React from 'react';
import { Copy, PackagePlus, CheckCircle2, AlertTriangle } from 'lucide-react';
import { formatCurrency, getCategoryBadgeClass } from '../utils';

export default function ReorderView({ db, onNavigate, notify }) {
  const cur = db.storeInfo?.currency || '₹';

  const lowStockItems = db.items
    .filter((i) => i.stock <= i.minStock)
    .map((item) => {
      const suggestedQty = Math.max(5, item.minStock * 2 - item.stock);
      return {
        ...item,
        suggestedQty,
        estCost: suggestedQty * item.costPrice,
      };
    });

  const totalEstOrderCost = lowStockItems.reduce((sum, i) => sum + i.estCost, 0);

  const copyOrderList = () => {
    if (lowStockItems.length === 0) return;
    const lines = [
      `Stock Reorder List — ${db.storeInfo?.name || 'Fancy Store'}`,
      `Date: ${new Date().toLocaleDateString('en-IN')}`,
      '--------------------------------',
      ...lowStockItems.map(
        (i, idx) =>
          `${idx + 1}. ${i.name} (${i.category}) — Order ${i.suggestedQty} ${i.unit} [Current: ${i.stock}]${
            i.supplier ? ` | Supplier: ${i.supplier}` : ''
          }`
      ),
      '--------------------------------',
      `Estimated Purchase Budget: ${formatCurrency(totalEstOrderCost, cur)}`,
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    notify('Order list copied! You can paste it directly into WhatsApp.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-[#2A1F24]">
            Items to Order (Restock List)
          </h1>
          <p className="text-sm text-[#7A6B70] mt-0.5">
            Automatic list of items running low or out of stock that need to be ordered back in.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {lowStockItems.length > 0 && (
            <button
              onClick={copyOrderList}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#2A1F24] border border-[#E5D5D0] text-xs font-medium whitespace-nowrap hover:bg-[#FAF7F5] transition cursor-pointer"
            >
              <Copy className="w-4 h-4 text-[#7A2E4D]" />
              Copy for WhatsApp
            </button>
          )}
          <button
            onClick={() => onNavigate('stock-in')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7A2E4D] text-white text-xs font-semibold whitespace-nowrap shadow-xs hover:bg-[#62223C] transition cursor-pointer"
          >
            <PackagePlus className="w-4 h-4" />
            Stock Arrived? Go to Stock-In
          </button>
        </div>
      </div>

      {/* Summary Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-amber-800 uppercase tracking-wider">
              Items Needing Reorder
            </p>
            <p className="text-2xl font-bold text-[#2A1F24] mt-0.5">{lowStockItems.length}</p>
          </div>
        </div>
        <div className="bg-white border border-[#EFE6E2] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#7A6B70] uppercase tracking-wider">
            Estimated Restock Budget
          </p>
          <p className="text-2xl font-bold text-[#7A2E4D] mt-1">
            {formatCurrency(totalEstOrderCost, cur)}
          </p>
          <p className="text-xs text-[#7A6B70] mt-0.5">
            Based on suggested reorder quantities & last purchase cost
          </p>
        </div>
      </div>

      {/* Reorder Table */}
      <div className="bg-white rounded-2xl border border-[#EFE6E2] shadow-2xs overflow-x-auto">
        {lowStockItems.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
            <h3 className="font-semibold text-[#2A1F24]">Everything is well-stocked!</h3>
            <p className="text-sm text-[#7A6B70] mt-1">
              No items are currently below their minimum stock level.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF7F5] border-b border-[#EFE6E2] text-xs text-[#7A6B70] uppercase">
              <tr>
                <th className="px-5 py-3.5 font-medium">Item</th>
                <th className="px-4 py-3.5 font-medium">Category</th>
                <th className="px-4 py-3.5 font-medium">Supplier</th>
                <th className="px-4 py-3.5 font-medium text-center">Current / Min</th>
                <th className="px-4 py-3.5 font-medium text-center">Suggested Order</th>
                <th className="px-4 py-3.5 font-medium text-right">Est. Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFEA]">
              {lowStockItems.map((item) => (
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
                  <td className="px-4 py-3.5 text-xs text-[#5E4E54]">
                    {item.supplier || 'Not assigned'}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        item.stock === 0
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.stock} / {item.minStock}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center font-semibold text-[#7A2E4D]">
                    +{item.suggestedQty} {item.unit}
                  </td>
                  <td className="px-4 py-3.5 text-right font-semibold text-[#2A1F24]">
                    {formatCurrency(item.estCost, cur)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
