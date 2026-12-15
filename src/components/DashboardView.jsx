import React from 'react';
import {
  IndianRupee,
  TrendingUp,
  AlertTriangle,
  Package,
  Receipt,
  PackagePlus,
  ShoppingBag,
  ArrowRight,
} from 'lucide-react';
import { formatCurrency, formatDateTime, isToday, getCategoryBadgeClass } from '../utils';

export default function DashboardView({ db, onNavigate, onViewReceipt }) {
  const cur = db.storeInfo?.currency || '₹';

  const todaySales = db.sales.filter((s) => isToday(s.date));
  const todayRevenue = todaySales.reduce((sum, s) => sum + s.grandTotal, 0);
  const todayProfit = todaySales.reduce((sum, s) => sum + (s.profit || 0), 0);

  const totalRevenue = db.sales.reduce((sum, s) => sum + s.grandTotal, 0);
  const totalProfit = db.sales.reduce((sum, s) => sum + (s.profit || 0), 0);

  const lowStockItems = db.items.filter((i) => i.stock <= i.minStock);
  const totalStockUnits = db.items.reduce((sum, i) => sum + i.stock, 0);
  const totalStockValue = db.items.reduce((sum, i) => sum + i.stock * i.costPrice, 0);

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#2A1F24]">
            Welcome back to {db.storeInfo?.name || 'Your Store'}
          </h1>
          <p className="text-sm text-[#7A6B70] mt-0.5">
            Here is today's snapshot of your billing, stock, and accounts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => onNavigate('billing')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#7A2E4D] text-white text-sm font-medium shadow-xs hover:bg-[#62223C] transition cursor-pointer"
          >
            <Receipt className="w-4 h-4" />
            New Customer Bill
          </button>
          <button
            onClick={() => onNavigate('stock-in')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#7A2E4D] border border-[#E5D5D0] text-sm font-medium hover:bg-[#FDF6F4] transition cursor-pointer"
          >
            <PackagePlus className="w-4 h-4" />
            Add Bought Stock
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#EFE6E2] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#7A6B70] uppercase tracking-wider">
              Today's Sales
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#7A2E4D] flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#2A1F24] mt-3">
            {formatCurrency(todayRevenue, cur)}
          </p>
          <p className="text-xs text-[#7A6B70] mt-1">
            {todaySales.length} bill{todaySales.length === 1 ? '' : 's'} today • All-time:{' '}
            {formatCurrency(totalRevenue, cur)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#EFE6E2] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#7A6B70] uppercase tracking-wider">
              Est. Gross Profit
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#2A1F24] mt-3">
            {formatCurrency(totalProfit, cur)}
          </p>
          <p className="text-xs text-emerald-700 mt-1">
            Today: {formatCurrency(todayProfit, cur)}
          </p>
        </div>

        <div
          onClick={() => onNavigate('reorder')}
          className="bg-white rounded-2xl p-5 border border-[#EFE6E2] shadow-2xs hover:border-amber-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#7A6B70] uppercase tracking-wider">
              Items to Reorder
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#2A1F24] mt-3">{lowStockItems.length}</p>
          <p className="text-xs text-amber-700 mt-1 flex items-center gap-1">
            Need restocking soon <ArrowRight className="w-3 h-3" />
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#EFE6E2] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#7A6B70] uppercase tracking-wider">
              Inventory Value
            </span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-[#2A1F24] mt-3">
            {formatCurrency(totalStockValue, cur)}
          </p>
          <p className="text-xs text-[#7A6B70] mt-1">
            {db.items.length} products • {totalStockUnits} total units
          </p>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock / Reorder Alert Panel */}
        <div className="bg-white rounded-2xl border border-[#EFE6E2] shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EFE6E2] flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-[#2A1F24]">Low Stock — Needs Ordering</h2>
              <p className="text-xs text-[#7A6B70]">Items at or below minimum stock level</p>
            </div>
            <button
              onClick={() => onNavigate('reorder')}
              className="text-xs font-medium text-[#7A2E4D] hover:underline cursor-pointer"
            >
              View Order List →
            </button>
          </div>
          <div className="divide-y divide-[#F5EFEA]">
            {lowStockItems.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#7A6B70]">
                All items are well-stocked right now!
              </div>
            ) : (
              lowStockItems.slice(0, 6).map((item) => (
                <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#2A1F24] truncate">{item.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${getCategoryBadgeClass(
                          item.category
                        )}`}
                      >
                        {item.category}
                      </span>
                      {item.supplier && (
                        <span className="text-xs text-[#8A7A80] truncate">{item.supplier}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-lg ${
                        item.stock === 0
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {item.stock} left (min {item.minStock})
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Customer Bills */}
        <div className="bg-white rounded-2xl border border-[#EFE6E2] shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EFE6E2] flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-[#2A1F24]">Recent Customer Bills</h2>
              <p className="text-xs text-[#7A6B70]">Click any bill to view or reprint receipt</p>
            </div>
            <button
              onClick={() => onNavigate('accounts')}
              className="text-xs font-medium text-[#7A2E4D] hover:underline cursor-pointer"
            >
              All Accounts →
            </button>
          </div>
          <div className="divide-y divide-[#F5EFEA]">
            {db.sales.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#7A6B70]">
                No bills created yet. Start billing your first customer!
              </div>
            ) : (
              db.sales.slice(0, 6).map((sale) => (
                <button
                  key={sale.id}
                  onClick={() => onViewReceipt(sale)}
                  className="w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAF7F5] transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#FAF2F5] text-[#7A2E4D] flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#2A1F24] truncate">
                        {sale.customerName}{' '}
                        <span className="text-xs font-normal text-[#8A7A80]">
                          • {sale.invoiceNo}
                        </span>
                      </p>
                      <p className="text-xs text-[#7A6B70]">
                        {sale.items.length} item{sale.items.length > 1 ? 's' : ''} •{' '}
                        {formatDateTime(sale.date)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-[#2A1F24]">
                      {formatCurrency(sale.grandTotal, cur)}
                    </p>
                    <span className="text-[11px] text-[#7A2E4D] font-medium">
                      {sale.paymentMode}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
