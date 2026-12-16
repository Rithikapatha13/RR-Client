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
import { Icon3D, CategoryIcon3D } from './BrandAssets';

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
      <div className="card-3d rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-white via-white to-[#FDF2F6]">
        <div>
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#7A2E4D] bg-[#FAF2F5] px-2.5 py-1 rounded-full mb-2">
            Store Overview
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2A1F24]">
            Welcome to {db.storeInfo?.name || 'RR FASHIONS'}
          </h1>
          <p className="text-sm text-[#7A6B70] mt-1">
            Track today's billing, stock alerts, and accounts at a glance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            onClick={() => onNavigate('billing')}
            className="btn-3d-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer"
          >
            <Receipt className="w-4 h-4" />
            New Customer Bill
          </button>
          <button
            onClick={() => onNavigate('stock-in')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#7A2E4D] border border-[#E5D5D0] text-sm font-semibold hover:bg-[#FDF6F4] transition cursor-pointer shadow-2xs"
          >
            <PackagePlus className="w-4 h-4" />
            Add Bought Stock
          </button>
        </div>
      </div>

      {/* KPI Cards with 3D Glossy Icons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-3d card-3d-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#7A6B70] uppercase tracking-wider">
              Today's Sales
            </span>
            <Icon3D icon={IndianRupee} tone="plum" size="md" />
          </div>
          <p className="text-2xl font-bold text-[#2A1F24] mt-3">
            {formatCurrency(todayRevenue, cur)}
          </p>
          <p className="text-xs text-[#7A6B70] mt-1">
            {todaySales.length} bill{todaySales.length === 1 ? '' : 's'} today • All-time:{' '}
            {formatCurrency(totalRevenue, cur)}
          </p>
        </div>

        <div className="card-3d card-3d-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#7A6B70] uppercase tracking-wider">
              Est. Gross Profit
            </span>
            <Icon3D icon={TrendingUp} tone="emerald" size="md" />
          </div>
          <p className="text-2xl font-bold text-[#2A1F24] mt-3">
            {formatCurrency(totalProfit, cur)}
          </p>
          <p className="text-xs text-emerald-700 font-medium mt-1">
            Today: {formatCurrency(todayProfit, cur)}
          </p>
        </div>

        <div
          onClick={() => onNavigate('reorder')}
          className="card-3d card-3d-hover rounded-2xl p-5 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#7A6B70] uppercase tracking-wider">
              Items to Reorder
            </span>
            <Icon3D icon={AlertTriangle} tone="amber" size="md" />
          </div>
          <p className="text-2xl font-bold text-[#2A1F24] mt-3">{lowStockItems.length}</p>
          <p className="text-xs text-amber-700 font-medium mt-1 flex items-center gap-1">
            Need restocking soon <ArrowRight className="w-3 h-3" />
          </p>
        </div>

        <div className="card-3d card-3d-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#7A6B70] uppercase tracking-wider">
              Inventory Value
            </span>
            <Icon3D icon={Package} tone="purple" size="md" />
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
