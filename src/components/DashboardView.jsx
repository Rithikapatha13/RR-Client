import React, { useState, useMemo } from 'react';
import {
  IndianRupee,
  TrendingUp,
  AlertTriangle,
  Package,
  Receipt,
  PackagePlus,
  ShoppingBag,
  ArrowRight,
  Copy,
  Calendar,
  BarChart3,
  PieChart,
} from 'lucide-react';
import { formatCurrency, formatDateTime, getCategoryBadgeClass } from '../utils';
import { Icon3D, CategoryIcon3D } from './BrandAssets';

export default function DashboardView({ db, onNavigate, onViewReceipt, notify }) {
  const cur = db.storeInfo?.currency || '₹';
  const todayStr = new Date().toISOString().slice(0, 10);
  const monthStartStr = `${todayStr.slice(0, 7)}-01`;

  const [period, setPeriod] = useState('today'); // 'today' | 'month' | 'custom' | 'all'
  const [fromDate, setFromDate] = useState(monthStartStr);
  const [toDate, setToDate] = useState(todayStr);

  // Filter sales by selected period
  const filteredSales = useMemo(() => {
    return db.sales.filter((s) => {
      const d = (s.date || '').slice(0, 10);
      if (period === 'today') return d === todayStr;
      if (period === 'month') return d >= monthStartStr && d <= todayStr;
      if (period === 'custom') return d >= fromDate && d <= toDate;
      return true;
    });
  }, [db.sales, period, todayStr, monthStartStr, fromDate, toDate]);

  const periodLabel =
    period === 'today'
      ? `Today (${todayStr})`
      : period === 'month'
      ? `This Month (${new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' })})`
      : period === 'custom'
      ? `${fromDate} to ${toDate}`
      : 'All Time';

  const periodRevenue = filteredSales.reduce((sum, s) => sum + s.grandTotal, 0);
  const periodProfit = filteredSales.reduce((sum, s) => sum + (s.profit || 0), 0);

  const paymentSplit = useMemo(() => {
    const totals = { UPI: 0, Cash: 0, Card: 0, Credit: 0 };
    for (const s of filteredSales) {
      const mode = s.paymentMode || 'Cash';
      if (totals[mode] !== undefined) {
        totals[mode] += s.grandTotal;
      } else {
        totals.Cash += s.grandTotal;
      }
    }
    return totals;
  }, [filteredSales]);

  // 7-Day Sales Trend Bar Chart Data
  const last7Days = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      const iso = dt.toISOString().slice(0, 10);
      const label = dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      const daySales = db.sales.filter((s) => (s.date || '').slice(0, 10) === iso);
      const revenue = daySales.reduce((sum, s) => sum + s.grandTotal, 0);
      const profit = daySales.reduce((sum, s) => sum + (s.profit || 0), 0);
      days.push({ iso, label, revenue, profit, count: daySales.length });
    }
    return days;
  }, [db.sales]);

  const maxDayRevenue = Math.max(1, ...last7Days.map((d) => d.revenue));

  // Category Breakdown for selected period
  const categoryStats = useMemo(() => {
    const map = new Map();
    for (const s of filteredSales) {
      for (const item of s.items || []) {
        const cat = item.category || 'General';
        map.set(cat, (map.get(cat) || 0) + (Number(item.total) || 0));
      }
    }
    return Array.from(map.entries())
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [filteredSales]);

  const maxCatTotal = Math.max(1, ...categoryStats.map((c) => c.total));

  const lowStockItems = db.items.filter((i) => i.stock <= i.minStock);
  const totalStockUnits = db.items.reduce((sum, i) => sum + i.stock, 0);
  const totalStockValue = db.items.reduce((sum, i) => sum + i.stock * i.costPrice, 0);

  // 1-Click Neat Copyable Sales Report
  const handleCopyReport = () => {
    const storeName = db.storeInfo?.name || 'RR FASHIONS';
    const lines = [
      `📊 *${storeName} — SALES REPORT*`,
      `Period: *${periodLabel}*`,
      `━━━━━━━━━━━━━━━━━━━━`,
      `💰 Total Sales: *${formatCurrency(periodRevenue, cur)}*`,
      `📈 Gross Profit: *${formatCurrency(periodProfit, cur)}*`,
      `🧾 Total Bills: *${filteredSales.length}*`,
      `━━━━━━━━━━━━━━━━━━━━`,
      `*Payment Breakdown:*`,
      `• UPI: ${formatCurrency(paymentSplit.UPI, cur)}`,
      `• Cash: ${formatCurrency(paymentSplit.Cash, cur)}`,
      paymentSplit.Card > 0 ? `• Card: ${formatCurrency(paymentSplit.Card, cur)}` : '',
      paymentSplit.Credit > 0 ? `• Udhaar (Credit): ${formatCurrency(paymentSplit.Credit, cur)}` : '',
      categoryStats.length > 0 ? `━━━━━━━━━━━━━━━━━━━━` : '',
      categoryStats.length > 0 ? `*Top Categories:*` : '',
      ...categoryStats.map(
        (c, idx) => `${idx + 1}. ${c.category}: ${formatCurrency(c.total, cur)}`
      ),
      `━━━━━━━━━━━━━━━━━━━━`,
      `📦 Low Stock Alerts: ${lowStockItems.length} item${lowStockItems.length === 1 ? '' : 's'}`,
    ].filter(Boolean);

    navigator.clipboard.writeText(lines.join('\n'));
    notify?.(`Copied neat ${period === 'today' ? "Today's" : period === 'month' ? 'Monthly' : 'Custom'} Sales Report!`);
  };

  return (
    <div className="space-y-6">
      {/* Rich Boutique Hero Banner */}
      <div
        className="rounded-3xl p-5 sm:p-6 text-white relative overflow-hidden shadow-lg"
        style={{
          background: 'linear-gradient(135deg, #6B213F 0%, #8C3357 55%, #B85D79 100%)',
        }}
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider bg-white/15 backdrop-blur-xs px-3 py-1 rounded-full">
              ✨ {db.storeInfo?.name || 'RR FASHIONS'} • Live Analytics
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-2">
              Store Performance Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-rose-100 mt-1">
              Viewing: <strong>{periodLabel}</strong> • {filteredSales.length} bill
              {filteredSales.length === 1 ? '' : 's'} recorded
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={handleCopyReport}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-xs text-white text-xs sm:text-sm font-semibold border border-white/25 transition cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              Copy Neat Report
            </button>
            <button
              onClick={() => onNavigate('billing')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#7A2E4D] text-xs sm:text-sm font-bold shadow-md hover:bg-rose-50 transition cursor-pointer"
            >
              <Receipt className="w-4 h-4" />
              New Bill
            </button>
            <button
              onClick={() => onNavigate('stock-in')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#4A142B]/60 hover:bg-[#4A142B]/80 text-white text-xs sm:text-sm font-semibold border border-white/15 transition cursor-pointer"
            >
              <PackagePlus className="w-4 h-4" />
              Add Stock
            </button>
          </div>
        </div>
      </div>

      {/* Period Filter Bar (Today / This Month / Custom Date / All Time) */}
      <div className="card-3d rounded-2xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'today', label: 'Today' },
            { id: 'month', label: 'This Month' },
            { id: 'custom', label: 'Custom Date' },
            { id: 'all', label: 'All Time' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setPeriod(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                period === tab.id
                  ? 'btn-3d-primary text-white'
                  : 'bg-[#FAF7F5] text-[#5E4E54] hover:bg-[#EFE6E2]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {period === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Calendar className="w-4 h-4 text-[#7A2E4D]" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F5] border border-[#E5D5D0] font-medium"
            />
            <span className="text-[#7A6B70]">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F5] border border-[#E5D5D0] font-medium"
            />
          </div>
        )}
      </div>

      {/* 4 KPI Cards with 3D Glossy Icons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-3d card-3d-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#7A6B70] uppercase tracking-wider">
              {period === 'today' ? "Today's Sales" : period === 'month' ? 'Monthly Sales' : 'Period Sales'}
            </span>
            <Icon3D icon={IndianRupee} tone="plum" size="md" />
          </div>
          <p className="text-2xl font-bold text-[#2A1F24] mt-3">
            {formatCurrency(periodRevenue, cur)}
          </p>
          <p className="text-xs text-[#7A6B70] mt-1">
            UPI {formatCurrency(paymentSplit.UPI, cur)} • Cash {formatCurrency(paymentSplit.Cash, cur)}
          </p>
        </div>

        <div className="card-3d card-3d-hover rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#7A6B70] uppercase tracking-wider">
              Gross Profit
            </span>
            <Icon3D icon={TrendingUp} tone="emerald" size="md" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-3">
            {formatCurrency(periodProfit, cur)}
          </p>
          <p className="text-xs text-[#7A6B70] mt-1">
            Margin:{' '}
            {periodRevenue > 0 ? `${Math.round((periodProfit / periodRevenue) * 100)}%` : '0%'}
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
              Total Stock Value
            </span>
            <Icon3D icon={Package} tone="purple" size="md" />
          </div>
          <p className="text-2xl font-bold text-[#2A1F24] mt-3">
            {formatCurrency(totalStockValue, cur)}
          </p>
          <p className="text-xs text-[#7A6B70] mt-1">
            {db.items.length} products • {totalStockUnits} units in shop
          </p>
        </div>
      </div>

      {/* Visual Graphs Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 7-Day Sales Bar Chart */}
        <div className="lg:col-span-7 card-3d rounded-2xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <Icon3D icon={BarChart3} tone="plum" size="sm" />
              <div>
                <h2 className="font-semibold text-[#2A1F24]">Last 7 Days Sales Trend</h2>
                <p className="text-xs text-[#7A6B70]">Daily revenue comparison</p>
              </div>
            </div>
          </div>

          <div className="h-48 flex items-end justify-between gap-2 sm:gap-3 pt-6 px-1">
            {last7Days.map((day) => {
              const pct = Math.max(6, Math.round((day.revenue / maxDayRevenue) * 100));
              const isTodayBar = day.iso === todayStr;
              return (
                <div key={day.iso} className="flex-1 flex flex-col items-center gap-1.5 group">
                  <span className="text-[10px] font-semibold text-[#7A2E4D] opacity-85 group-hover:opacity-100">
                    {day.revenue > 0 ? formatCurrency(day.revenue, cur) : '—'}
                  </span>
                  <div className="w-full max-w-[44px] h-32 bg-[#FAF2F5] rounded-xl flex items-end p-1 overflow-hidden">
                    <div
                      className="w-full rounded-lg transition-all duration-500"
                      style={{
                        height: `${day.revenue > 0 ? pct : 4}%`,
                        background: isTodayBar
                          ? 'linear-gradient(180deg, #A3436A 0%, #6D2140 100%)'
                          : 'linear-gradient(180deg, #D98CA6 0%, #9E4B6C 100%)',
                      }}
                      title={`${day.label}: ${formatCurrency(day.revenue, cur)} (${day.count} bills)`}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-medium ${
                      isTodayBar ? 'text-[#7A2E4D] font-bold' : 'text-[#7A6B70]'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Categories Chart */}
        <div className="lg:col-span-5 card-3d rounded-2xl p-5">
          <div className="flex items-center gap-2.5 mb-4">
            <Icon3D icon={PieChart} tone="rose" size="sm" />
            <div>
              <h2 className="font-semibold text-[#2A1F24]">Top Selling Categories</h2>
              <p className="text-xs text-[#7A6B70]">{periodLabel}</p>
            </div>
          </div>

          {categoryStats.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#7A6B70]">
              No sales in this period yet.
            </div>
          ) : (
            <div className="space-y-3.5">
              {categoryStats.map((cat) => {
                const widthPct = Math.max(8, Math.round((cat.total / maxCatTotal) * 100));
                return (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 font-medium text-[#2A1F24]">
                        <CategoryIcon3D category={cat.category} size="sm" />
                        <span>{cat.category}</span>
                      </div>
                      <span className="font-bold text-[#7A2E4D]">
                        {formatCurrency(cat.total, cur)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#FAF2F5] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${widthPct}%`,
                          background: 'linear-gradient(90deg, #8F3659 0%, #D49B6A 100%)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Low Stock & Recent Bills */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-3d rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EFE6E2] flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-[#2A1F24]">Low Stock — Needs Ordering</h2>
              <p className="text-xs text-[#7A6B70]">Items at or below minimum stock level</p>
            </div>
            <button
              onClick={() => onNavigate('reorder')}
              className="text-xs font-semibold text-[#7A2E4D] hover:underline cursor-pointer"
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
              lowStockItems.slice(0, 5).map((item) => (
                <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <CategoryIcon3D category={item.category} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#2A1F24] truncate">{item.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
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
                  </div>
                  <span
                    className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-lg ${
                      item.stock === 0
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.stock} left
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card-3d rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EFE6E2] flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-[#2A1F24]">Recent Bills ({periodLabel})</h2>
              <p className="text-xs text-[#7A6B70]">Tap any bill to view, edit, or share</p>
            </div>
            <button
              onClick={() => onNavigate('accounts')}
              className="text-xs font-semibold text-[#7A2E4D] hover:underline cursor-pointer"
            >
              All Accounts →
            </button>
          </div>
          <div className="divide-y divide-[#F5EFEA]">
            {filteredSales.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#7A6B70]">
                No bills found for {periodLabel}.
              </div>
            ) : (
              filteredSales.slice(0, 5).map((sale) => (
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
