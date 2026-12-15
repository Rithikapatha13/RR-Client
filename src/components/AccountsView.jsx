import React, { useState } from 'react';
import {
  IndianRupee,
  TrendingUp,
  ArrowDownRight,
  Wallet,
  Plus,
  Trash2,
  Receipt,
  CheckCircle2,
  Calculator,
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '../utils';

const EXPENSE_CATEGORIES = [
  'Stock Purchase',
  'Rent',
  'Electricity',
  'Staff Salary',
  'Packaging',
  'Transport',
  'Maintenance',
  'Other',
];

export default function AccountsView({
  db,
  onCreateExpense,
  onDeleteExpense,
  onSaveDailyClosing,
  onViewReceipt,
}) {
  const cur = db.storeInfo?.currency || '₹';
  const [tab, setTab] = useState('sales'); // 'sales' | 'closing' | 'expenses' | 'purchases'

  const [expCat, setExpCat] = useState('Packaging');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expMode, setExpMode] = useState('Cash');

  const [closingDate, setClosingDate] = useState(new Date().toISOString().slice(0, 10));
  const [actualCash, setActualCash] = useState('');
  const [closingNotes, setClosingNotes] = useState('');

  // Daily Closing calculations for selected closingDate
  const isSameDay = (iso) => (iso || '').slice(0, 10) === closingDate;
  const daySales = db.sales.filter((s) => isSameDay(s.date));
  const dayKhata = (db.khataPayments || []).filter((k) => isSameDay(k.date));
  const dayExpenses = db.expenses.filter((e) => isSameDay(e.date));

  const dayCashSales = daySales
    .filter((s) => s.paymentMode === 'Cash')
    .reduce((sum, s) => sum + (s.amountPaid ?? s.grandTotal), 0);
  const dayUpiSales = daySales
    .filter((s) => s.paymentMode === 'UPI')
    .reduce((sum, s) => sum + (s.amountPaid ?? s.grandTotal), 0);
  const dayCardSales = daySales
    .filter((s) => s.paymentMode === 'Card')
    .reduce((sum, s) => sum + (s.amountPaid ?? s.grandTotal), 0);
  const dayCreditGiven = daySales.reduce((sum, s) => sum + (Number(s.balanceDue) || 0), 0);

  const dayKhataCash = dayKhata
    .filter((k) => k.paymentMode === 'Cash')
    .reduce((sum, k) => sum + k.amount, 0);
  const dayKhataUpi = dayKhata
    .filter((k) => k.paymentMode === 'UPI')
    .reduce((sum, k) => sum + k.amount, 0);

  const dayCashExpenses = dayExpenses
    .filter((e) => e.paymentMode === 'Cash')
    .reduce((sum, e) => sum + e.amount, 0);

  const expectedCashInDrawer = dayCashSales + dayKhataCash - dayCashExpenses;
  const actualCashNum = actualCash === '' ? expectedCashInDrawer : Number(actualCash) || 0;
  const cashDifference = actualCashNum - expectedCashInDrawer;

  const handleSaveClosing = async (e) => {
    e.preventDefault();
    await onSaveDailyClosing({
      date: closingDate,
      cashSales: dayCashSales,
      upiSales: dayUpiSales,
      cardSales: dayCardSales,
      creditGiven: dayCreditGiven,
      khataCashCollected: dayKhataCash,
      khataUpiCollected: dayKhataUpi,
      cashExpenses: dayCashExpenses,
      expectedCashInDrawer,
      actualCashCounted: actualCashNum,
      difference: cashDifference,
      notes: closingNotes,
    });
    setClosingNotes('');
  };

  const totalRevenue = db.sales.reduce((s, x) => s + x.grandTotal, 0);
  const grossProfit = db.sales.reduce((s, x) => s + (x.profit || 0), 0);
  const totalExpenses = db.expenses.reduce((s, x) => s + x.amount, 0);
  const netCashFlow = totalRevenue - totalExpenses;

  const cashSales = db.sales
    .filter((s) => s.paymentMode === 'Cash')
    .reduce((sum, s) => sum + s.grandTotal, 0);
  const upiSales = db.sales
    .filter((s) => s.paymentMode === 'UPI')
    .reduce((sum, s) => sum + s.grandTotal, 0);
  const cardSales = db.sales
    .filter((s) => s.paymentMode === 'Card')
    .reduce((sum, s) => sum + s.grandTotal, 0);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expAmount || Number(expAmount) <= 0) return;
    await onCreateExpense({
      category: expCat,
      description: expDesc,
      amount: Number(expAmount),
      paymentMode: expMode,
    });
    setExpDesc('');
    setExpAmount('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#2A1F24]">
          Accounts & Financial Ledger
        </h1>
        <p className="text-sm text-[#7A6B70] mt-0.5">
          Track all sales income, profits, expenses, payment modes, and stock purchase history.
        </p>
      </div>

      {/* Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#EFE6E2]">
          <div className="flex items-center justify-between text-xs text-[#7A6B70] uppercase font-medium">
            <span>Total Sales Income</span>
            <IndianRupee className="w-4 h-4 text-[#7A2E4D]" />
          </div>
          <p className="text-2xl font-bold text-[#2A1F24] mt-2">
            {formatCurrency(totalRevenue, cur)}
          </p>
          <p className="text-[11px] text-[#7A6B70] mt-1">
            UPI: {formatCurrency(upiSales, cur)} • Cash: {formatCurrency(cashSales, cur)}
            {cardSales > 0 ? ` • Card: ${formatCurrency(cardSales, cur)}` : ''}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#EFE6E2]">
          <div className="flex items-center justify-between text-xs text-[#7A6B70] uppercase font-medium">
            <span>Gross Profit (Margin)</span>
            <TrendingUp className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">
            {formatCurrency(grossProfit, cur)}
          </p>
          <p className="text-[11px] text-[#7A6B70] mt-1">
            Selling price minus item cost
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#EFE6E2]">
          <div className="flex items-center justify-between text-xs text-[#7A6B70] uppercase font-medium">
            <span>Total Expenses</span>
            <ArrowDownRight className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-bold text-rose-700 mt-2">
            {formatCurrency(totalExpenses, cur)}
          </p>
          <p className="text-[11px] text-[#7A6B70] mt-1">
            {db.expenses.length} recorded expense{db.expenses.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#EFE6E2]">
          <div className="flex items-center justify-between text-xs text-[#7A6B70] uppercase font-medium">
            <span>Net Cash Flow</span>
            <Wallet className="w-4 h-4 text-[#7A2E4D]" />
          </div>
          <p
            className={`text-2xl font-bold mt-2 ${
              netCashFlow >= 0 ? 'text-[#2A1F24]' : 'text-red-600'
            }`}
          >
            {formatCurrency(netCashFlow, cur)}
          </p>
          <p className="text-[11px] text-[#7A6B70] mt-1">Income minus all expenses</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#EFE6E2]">
        {[
          { id: 'sales', label: `Sales Bills (${db.sales.length})` },
          { id: 'closing', label: 'Daily Closing Tally' },
          { id: 'expenses', label: `Expenses (${db.expenses.length})` },
          { id: 'purchases', label: `Stock-In History (${db.stockLogs.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
              tab === t.id
                ? 'border-[#7A2E4D] text-[#7A2E4D]'
                : 'border-transparent text-[#7A6B70] hover:text-[#2A1F24]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'sales' && (
        <div className="bg-white rounded-2xl border border-[#EFE6E2] overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF7F5] border-b border-[#EFE6E2] text-xs text-[#7A6B70] uppercase">
              <tr>
                <th className="px-5 py-3.5 font-medium">Bill No & Date</th>
                <th className="px-4 py-3.5 font-medium">Customer</th>
                <th className="px-4 py-3.5 font-medium">Items</th>
                <th className="px-4 py-3.5 font-medium">Mode</th>
                <th className="px-4 py-3.5 font-medium text-right">Total</th>
                <th className="px-4 py-3.5 font-medium text-right">Profit</th>
                <th className="px-4 py-3.5 font-medium text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFEA]">
              {db.sales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-[#7A6B70]">
                    No sales recorded yet.
                  </td>
                </tr>
              ) : (
                db.sales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-[#FAF7F5]/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#2A1F24]">{sale.invoiceNo}</p>
                      <p className="text-xs text-[#8A7A80]">{formatDateTime(sale.date)}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#2A1F24]">{sale.customerName}</p>
                      {sale.customerPhone && (
                        <p className="text-xs text-[#8A7A80]">{sale.customerPhone}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#5E4E54]">
                      {sale.items.map((i) => `${i.name} (×${i.qty})`).join(', ')}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#FAF2F5] text-[#7A2E4D]">
                        {sale.paymentMode}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-[#2A1F24]">
                      {formatCurrency(sale.grandTotal, cur)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium text-emerald-700">
                      {formatCurrency(sale.profit || 0, cur)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        onClick={() => onViewReceipt(sale)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF7F5] border border-[#EFE6E2] text-xs font-medium text-[#7A2E4D] hover:bg-[#FAF2F5] cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'closing' && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveClosing}
            className="bg-white rounded-2xl border border-[#EFE6E2] p-5 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F5EFEA] pb-4">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#7A2E4D]" />
                <div>
                  <h2 className="font-semibold text-[#2A1F24]">
                    Daily Closing — Cash & UPI Tally
                  </h2>
                  <p className="text-xs text-[#7A6B70]">
                    End-of-day drawer check for {closingDate}
                  </p>
                </div>
              </div>
              <input
                type="date"
                value={closingDate}
                onChange={(e) => {
                  setClosingDate(e.target.value);
                  setActualCash('');
                }}
                className="px-3 py-1.5 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-xs font-medium"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-[#FAF7F5] rounded-xl p-3.5 border border-[#EFE6E2]">
                <p className="text-[11px] text-[#7A6B70]">Cash Sales</p>
                <p className="text-lg font-bold text-[#2A1F24] mt-0.5">
                  {formatCurrency(dayCashSales, cur)}
                </p>
              </div>
              <div className="bg-[#FAF7F5] rounded-xl p-3.5 border border-[#EFE6E2]">
                <p className="text-[11px] text-[#7A6B70]">UPI Sales (+ Khata UPI)</p>
                <p className="text-lg font-bold text-[#7A2E4D] mt-0.5">
                  {formatCurrency(dayUpiSales + dayKhataUpi, cur)}
                </p>
              </div>
              <div className="bg-[#FAF7F5] rounded-xl p-3.5 border border-[#EFE6E2]">
                <p className="text-[11px] text-[#7A6B70]">Khata Cash Collected</p>
                <p className="text-lg font-bold text-emerald-700 mt-0.5">
                  + {formatCurrency(dayKhataCash, cur)}
                </p>
              </div>
              <div className="bg-[#FAF7F5] rounded-xl p-3.5 border border-[#EFE6E2]">
                <p className="text-[11px] text-[#7A6B70]">Cash Expenses Paid</p>
                <p className="text-lg font-bold text-rose-700 mt-0.5">
                  - {formatCurrency(dayCashExpenses, cur)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end bg-[#FAF2F5]/60 border border-[#EFE6E2] rounded-xl p-4">
              <div>
                <p className="text-xs font-medium text-[#7A6B70]">Expected Cash in Drawer</p>
                <p className="text-2xl font-bold text-[#2A1F24] mt-1">
                  {formatCurrency(expectedCashInDrawer, cur)}
                </p>
                {dayCreditGiven > 0 && (
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Udhaar given today: {formatCurrency(dayCreditGiven, cur)}
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-medium text-[#7A6B70]">
                  Actual Cash Counted ({cur})
                </label>
                <input
                  type="number"
                  value={actualCash}
                  onChange={(e) => setActualCash(e.target.value)}
                  placeholder={String(expectedCashInDrawer)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-white border border-[#E5D5D0] text-sm font-semibold"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-[#7A6B70]">Difference</p>
                  <p
                    className={`text-base font-bold ${
                      cashDifference === 0
                        ? 'text-emerald-700'
                        : cashDifference > 0
                        ? 'text-blue-700'
                        : 'text-red-600'
                    }`}
                  >
                    {cashDifference === 0
                      ? 'Matched ✓'
                      : `${cashDifference > 0 ? '+' : ''}${formatCurrency(cashDifference, cur)}`}
                  </p>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#7A2E4D] text-white text-xs font-semibold hover:bg-[#62223C] cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Save Closing
                </button>
              </div>
            </div>

            <input
              type="text"
              value={closingNotes}
              onChange={(e) => setClosingNotes(e.target.value)}
              placeholder="Optional closing note (e.g. Cash deposited to bank)"
              className="w-full px-3.5 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-xs"
            />
          </form>

          {/* Past Daily Closings */}
          <div className="bg-white rounded-2xl border border-[#EFE6E2] overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-[#EFE6E2]">
              <h3 className="font-semibold text-sm text-[#2A1F24]">Saved Daily Closings</h3>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF7F5] border-b border-[#EFE6E2] text-xs text-[#7A6B70] uppercase">
                <tr>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium text-right">Cash Sales</th>
                  <th className="px-4 py-3 font-medium text-right">UPI Total</th>
                  <th className="px-4 py-3 font-medium text-right">Expected Cash</th>
                  <th className="px-4 py-3 font-medium text-right">Counted</th>
                  <th className="px-4 py-3 font-medium text-right">Diff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EFEA]">
                {(db.dailyClosings || []).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-xs text-[#7A6B70]">
                      No daily closings saved yet.
                    </td>
                  </tr>
                ) : (
                  db.dailyClosings.map((c) => (
                    <tr key={c.id}>
                      <td className="px-5 py-3 font-medium text-[#2A1F24]">{c.date}</td>
                      <td className="px-4 py-3 text-right">{formatCurrency(c.cashSales, cur)}</td>
                      <td className="px-4 py-3 text-right">
                        {formatCurrency(c.upiSales + (c.khataUpiCollected || 0), cur)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatCurrency(c.expectedCashInDrawer, cur)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {formatCurrency(c.actualCashCounted, cur)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold ${
                          c.difference === 0 ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {c.difference === 0 ? 'Matched' : formatCurrency(c.difference, cur)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'expenses' && (
        <div className="space-y-4">
          {/* Quick Add Expense Form */}
          <form
            onSubmit={handleAddExpense}
            className="bg-white rounded-2xl p-4 border border-[#EFE6E2] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-3">
              <label className="text-[11px] font-medium text-[#7A6B70]">Category</label>
              <select
                value={expCat}
                onChange={(e) => setExpCat(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-4">
              <label className="text-[11px] font-medium text-[#7A6B70]">Description</label>
              <input
                type="text"
                required
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                placeholder="e.g. Shop rent, Carry bags"
                className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-medium text-[#7A6B70]">Amount ({cur})</label>
              <input
                type="number"
                min="1"
                required
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="0"
                className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-medium text-[#7A6B70]">Mode</label>
              <select
                value={expMode}
                onChange={(e) => setExpMode(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
            <div className="sm:col-span-1">
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-[#7A2E4D] text-white text-sm font-semibold hover:bg-[#62223C] flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-[#EFE6E2] overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF7F5] border-b border-[#EFE6E2] text-xs text-[#7A6B70] uppercase">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Date</th>
                  <th className="px-4 py-3.5 font-medium">Category</th>
                  <th className="px-4 py-3.5 font-medium">Description</th>
                  <th className="px-4 py-3.5 font-medium">Mode</th>
                  <th className="px-4 py-3.5 font-medium text-right">Amount</th>
                  <th className="px-4 py-3.5 font-medium text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EFEA]">
                {db.expenses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-[#7A6B70]">
                      No expenses recorded yet.
                    </td>
                  </tr>
                ) : (
                  db.expenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-[#FAF7F5]/60">
                      <td className="px-5 py-3.5 text-xs text-[#6B5B60]">
                        {formatDateTime(exp.date)}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#2A1F24]">{exp.category}</td>
                      <td className="px-4 py-3.5 text-[#5E4E54]">{exp.description}</td>
                      <td className="px-4 py-3.5 text-xs text-[#7A6B70]">{exp.paymentMode}</td>
                      <td className="px-4 py-3.5 text-right font-bold text-rose-700">
                        {formatCurrency(exp.amount, cur)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          onClick={() => onDeleteExpense(exp.id)}
                          className="p-1.5 text-[#8A7A80] hover:text-red-600 cursor-pointer"
                          title="Delete expense"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'purchases' && (
        <div className="bg-white rounded-2xl border border-[#EFE6E2] overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF7F5] border-b border-[#EFE6E2] text-xs text-[#7A6B70] uppercase">
              <tr>
                <th className="px-5 py-3.5 font-medium">Date</th>
                <th className="px-4 py-3.5 font-medium">Supplier & Ref</th>
                <th className="px-4 py-3.5 font-medium">Items Added</th>
                <th className="px-4 py-3.5 font-medium text-right">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFEA]">
              {db.stockLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-[#7A6B70]">
                    No stock-in records yet.
                  </td>
                </tr>
              ) : (
                db.stockLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF7F5]/60">
                    <td className="px-5 py-3.5 text-xs text-[#6B5B60]">
                      {formatDateTime(log.date)}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#2A1F24]">{log.supplier}</p>
                      {log.invoiceRef && (
                        <p className="text-xs text-[#8A7A80]">Ref: {log.invoiceRef}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#5E4E54]">
                      {log.items.map((i) => `${i.name} (+${i.qtyAdded})`).join(', ')}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-[#2A1F24]">
                      {formatCurrency(log.totalCost, cur)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
