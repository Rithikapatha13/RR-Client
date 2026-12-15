import React, { useState, useMemo } from 'react';
import { Truck, IndianRupee, X, Clock, Plus } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../utils';

export default function SuppliersView({ db, onPaySupplier }) {
  const cur = db.storeInfo?.currency || '₹';
  const [payModal, setPayModal] = useState(null); // { supplier, pending }
  const [supplierInput, setSupplierInput] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [notes, setNotes] = useState('');
  const [recordAsExpense, setRecordAsExpense] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Build supplier summary from stockLogs, items, and supplierPayments
  const suppliers = useMemo(() => {
    const map = new Map();
    const ensure = (name) => {
      const clean = (name || '').trim();
      if (!clean) return null;
      const key = clean.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name: clean,
          totalPurchased: 0,
          totalPaid: 0,
          itemCount: 0,
        });
      }
      return map.get(key);
    };

    for (const item of db.items) {
      const s = ensure(item.supplier);
      if (s) s.itemCount += 1;
    }

    for (const log of db.stockLogs || []) {
      const s = ensure(log.supplier);
      if (s) s.totalPurchased += Number(log.totalCost) || 0;
    }

    for (const pay of db.supplierPayments || []) {
      const s = ensure(pay.supplier);
      if (s) s.totalPaid += Number(pay.amount) || 0;
    }

    return Array.from(map.values())
      .map((s) => ({
        ...s,
        balanceDue: Math.max(0, s.totalPurchased - s.totalPaid),
      }))
      .sort((a, b) => b.balanceDue - a.balanceDue);
  }, [db.items, db.stockLogs, db.supplierPayments]);

  const totalPurchasedAll = suppliers.reduce((s, x) => s + x.totalPurchased, 0);
  const totalPaidAll = suppliers.reduce((s, x) => s + x.totalPaid, 0);
  const totalPendingAll = suppliers.reduce((s, x) => s + x.balanceDue, 0);

  const openPay = (sup = null) => {
    setPayModal(sup || { name: '', balanceDue: 0 });
    setSupplierInput(sup ? sup.name : '');
    setAmount(sup && sup.balanceDue > 0 ? String(sup.balanceDue) : '');
    setPaymentMode('UPI');
    setNotes('');
    setRecordAsExpense(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supplierInput.trim() || !amount || Number(amount) <= 0) return;
    setSubmitting(true);
    try {
      await onPaySupplier({
        supplier: supplierInput.trim(),
        amount: Number(amount),
        paymentMode,
        notes,
        recordAsExpense,
      });
      setPayModal(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#2A1F24]">
            Supplier / Wholesaler Ledger
          </h1>
          <p className="text-sm text-[#7A6B70] mt-0.5">
            Track total stock purchased from each wholesaler, payments made, and pending dues.
          </p>
        </div>
        <button
          onClick={() => openPay(null)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7A2E4D] text-white text-xs font-semibold whitespace-nowrap hover:bg-[#62223C] transition cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          Record Supplier Payment
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#EFE6E2] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#7A6B70] uppercase tracking-wider">
            Total Stock Purchased
          </p>
          <p className="text-2xl font-bold text-[#2A1F24] mt-1">
            {formatCurrency(totalPurchasedAll, cur)}
          </p>
        </div>
        <div className="bg-white border border-[#EFE6E2] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#7A6B70] uppercase tracking-wider">
            Total Paid to Suppliers
          </p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">
            {formatCurrency(totalPaidAll, cur)}
          </p>
        </div>
        <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-5">
          <p className="text-xs font-medium text-rose-800 uppercase tracking-wider">
            Pending Supplier Dues
          </p>
          <p className="text-2xl font-bold text-rose-800 mt-1">
            {formatCurrency(totalPendingAll, cur)}
          </p>
        </div>
      </div>

      {/* Suppliers Table */}
      <div className="bg-white rounded-2xl border border-[#EFE6E2] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#FAF7F5] border-b border-[#EFE6E2] text-xs text-[#7A6B70] uppercase">
            <tr>
              <th className="px-5 py-3.5 font-medium">Supplier / Wholesaler</th>
              <th className="px-4 py-3.5 font-medium text-center">Products</th>
              <th className="px-4 py-3.5 font-medium text-right">Total Purchased</th>
              <th className="px-4 py-3.5 font-medium text-right">Paid</th>
              <th className="px-4 py-3.5 font-medium text-right">Pending Due</th>
              <th className="px-4 py-3.5 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5EFEA]">
            {suppliers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-[#7A6B70]">
                  No suppliers yet. Add supplier names in Inventory or Quick Stock-In.
                </td>
              </tr>
            ) : (
              suppliers.map((sup) => (
                <tr key={sup.name} className="hover:bg-[#FAF7F5]/60">
                  <td className="px-5 py-3.5 font-medium text-[#2A1F24] flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#FAF2F5] text-[#7A2E4D] flex items-center justify-center shrink-0">
                      <Truck className="w-4 h-4" />
                    </div>
                    {sup.name}
                  </td>
                  <td className="px-4 py-3.5 text-center text-xs text-[#6B5B60]">
                    {sup.itemCount} item{sup.itemCount === 1 ? '' : 's'}
                  </td>
                  <td className="px-4 py-3.5 text-right text-[#2A1F24]">
                    {formatCurrency(sup.totalPurchased, cur)}
                  </td>
                  <td className="px-4 py-3.5 text-right text-emerald-700 font-medium">
                    {formatCurrency(sup.totalPaid, cur)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-bold text-rose-700">
                    {formatCurrency(sup.balanceDue, cur)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      onClick={() => openPay(sup)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF2F5] text-[#7A2E4D] text-xs font-semibold hover:bg-[#F3E2E9] cursor-pointer"
                    >
                      <IndianRupee className="w-3.5 h-3.5" />
                      Pay
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Payment History */}
      <div className="bg-white rounded-2xl border border-[#EFE6E2] overflow-x-auto">
        <div className="px-5 py-4 border-b border-[#EFE6E2] flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#7A2E4D]" />
          <h2 className="font-semibold text-[#2A1F24]">Supplier Payment History</h2>
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-[#FAF7F5] border-b border-[#EFE6E2] text-xs text-[#7A6B70] uppercase">
            <tr>
              <th className="px-5 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Supplier</th>
              <th className="px-4 py-3 font-medium">Mode</th>
              <th className="px-4 py-3 font-medium">Notes</th>
              <th className="px-4 py-3 font-medium text-right">Amount Paid</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5EFEA]">
            {(db.supplierPayments || []).length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-xs text-[#7A6B70]">
                  No supplier payments recorded yet.
                </td>
              </tr>
            ) : (
              db.supplierPayments.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3 text-xs text-[#6B5B60]">{formatDateTime(p.date)}</td>
                  <td className="px-4 py-3 font-medium text-[#2A1F24]">{p.supplier}</td>
                  <td className="px-4 py-3 text-xs text-[#7A2E4D] font-medium">{p.paymentMode}</td>
                  <td className="px-4 py-3 text-xs text-[#6B5B60]">{p.notes || '—'}</td>
                  <td className="px-4 py-3 text-right font-bold text-[#2A1F24]">
                    {formatCurrency(p.amount, cur)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pay Supplier Modal */}
      {payModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl shadow-xl max-w-sm w-full border border-[#EFE6E2] overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#FAF7F5] border-b border-[#EFE6E2] flex items-center justify-between">
              <h3 className="font-semibold text-[#2A1F24]">Record Supplier Payment</h3>
              <button
                type="button"
                onClick={() => setPayModal(null)}
                className="p-1 text-[#7A6B70] hover:bg-[#EFE6E2] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">Supplier Name *</label>
                <input
                  type="text"
                  required
                  value={supplierInput}
                  onChange={(e) => setSupplierInput(e.target.value)}
                  placeholder="e.g. Sri Lakshmi Jewels"
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">Amount Paid ({cur}) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm font-semibold"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">Payment Mode</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">Note (optional)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Invoice #SLJ-882 settlement"
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#2A1F24] cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordAsExpense}
                  onChange={(e) => setRecordAsExpense(e.target.checked)}
                  className="accent-[#7A2E4D] w-4 h-4"
                />
                Also record in Accounts → Expenses
              </label>
            </div>
            <div className="px-5 py-3.5 bg-[#FAF7F5] border-t border-[#EFE6E2] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayModal(null)}
                className="px-4 py-2 rounded-xl text-xs text-[#6B5B60] hover:bg-[#EFE6E2] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-[#7A2E4D] text-white text-xs font-semibold hover:bg-[#62223C] cursor-pointer"
              >
                {submitting ? 'Saving...' : 'Save Payment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
