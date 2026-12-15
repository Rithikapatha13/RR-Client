import React, { useState, useMemo } from 'react';
import {
  Users,
  IndianRupee,
  CheckCircle2,
  X,
  Phone,
  Clock,
  MessageCircle,
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '../utils';

export default function KhataView({ db, onPayKhata, onViewReceipt }) {
  const cur = db.storeInfo?.currency || '₹';
  const [payingCustomer, setPayingCustomer] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('Cash');
  const [payNotes, setPayNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Group pending Udhaar by customer
  const customerAccounts = useMemo(() => {
    const map = new Map();
    for (const sale of db.sales) {
      const due = Number(sale.balanceDue) || 0;
      if (due <= 0) continue;
      const key = sale.customerName.trim().toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          customerName: sale.customerName,
          customerPhone: sale.customerPhone || '',
          totalDue: 0,
          pendingBills: [],
        });
      }
      const entry = map.get(key);
      entry.totalDue += due;
      if (sale.customerPhone && !entry.customerPhone) {
        entry.customerPhone = sale.customerPhone;
      }
      entry.pendingBills.push(sale);
    }
    return Array.from(map.values()).sort((a, b) => b.totalDue - a.totalDue);
  }, [db.sales]);

  const totalPendingUdhaar = customerAccounts.reduce((s, c) => s + c.totalDue, 0);
  const totalCollected = (db.khataPayments || []).reduce((s, p) => s + p.amount, 0);

  const openPayModal = (cust) => {
    setPayingCustomer(cust);
    setPayAmount(String(cust.totalDue));
    setPayMode('Cash');
    setPayNotes('');
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!payingCustomer || !payAmount || Number(payAmount) <= 0) return;
    setSubmitting(true);
    try {
      await onPayKhata({
        customerName: payingCustomer.customerName,
        customerPhone: payingCustomer.customerPhone,
        amount: Number(payAmount),
        paymentMode: payMode,
        notes: payNotes,
      });
      setPayingCustomer(null);
    } finally {
      setSubmitting(false);
    }
  };

  const sendWhatsAppReminder = (cust) => {
    const storeName = db.storeInfo?.name || 'RR FASHIONS';
    const msg = [
      `Hello ${cust.customerName},`,
      `This is a gentle reminder from *${storeName}*.`,
      `Your pending Khata (Udhaar) balance is *${formatCurrency(cust.totalDue, cur)}*.`,
      `Bills: ${cust.pendingBills.map((b) => b.invoiceNo).join(', ')}`,
      `Thank you!`,
    ].join('\n');
    const digits = String(cust.customerPhone || '').replace(/\D/g, '');
    const waPhone = digits.length === 10 ? `91${digits}` : digits;
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#2A1F24]">
          Customer Credit / Udhaar (Khata)
        </h1>
        <p className="text-sm text-[#7A6B70] mt-0.5">
          Track pending customer balances from Credit/Udhaar bills and record repayments in 1 click.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5">
          <p className="text-xs font-medium text-amber-900 uppercase tracking-wider">
            Total Pending Udhaar
          </p>
          <p className="text-2xl font-bold text-[#2A1F24] mt-1">
            {formatCurrency(totalPendingUdhaar, cur)}
          </p>
          <p className="text-xs text-amber-800 mt-1">
            Across {customerAccounts.length} customer{customerAccounts.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-white border border-[#EFE6E2] rounded-2xl p-5">
          <p className="text-xs font-medium text-[#7A6B70] uppercase tracking-wider">
            Total Khata Collected
          </p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">
            {formatCurrency(totalCollected, cur)}
          </p>
          <p className="text-xs text-[#7A6B70] mt-1">
            {(db.khataPayments || []).length} repayment{(db.khataPayments || []).length === 1 ? '' : 's'} received
          </p>
        </div>

        <div className="bg-white border border-[#EFE6E2] rounded-2xl p-5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FAF2F5] text-[#7A2E4D] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <p className="text-xs text-[#5E4E54] leading-relaxed">
            To add a new Udhaar entry, create a bill in <strong>Billing / POS</strong> and choose{' '}
            <strong>Udhaar</strong> as the payment mode.
          </p>
        </div>
      </div>

      {/* Pending Customers Table */}
      <div className="bg-white rounded-2xl border border-[#EFE6E2] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFE6E2]">
          <h2 className="font-semibold text-[#2A1F24]">Pending Customer Balances</h2>
        </div>
        {customerAccounts.length === 0 ? (
          <div className="p-10 text-center">
            <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto mb-2" />
            <p className="font-medium text-[#2A1F24]">No pending Udhaar right now!</p>
            <p className="text-xs text-[#7A6B70] mt-1">
              All customer bills are fully paid.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#F5EFEA]">
            {customerAccounts.map((cust) => (
              <div
                key={cust.customerName}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF7F5]/60"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <p className="font-semibold text-[#2A1F24]">{cust.customerName}</p>
                    {cust.customerPhone && (
                      <span className="inline-flex items-center gap-1 text-xs text-[#7A6B70]">
                        <Phone className="w-3 h-3" />
                        {cust.customerPhone}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {cust.pendingBills.map((b) => (
                      <button
                        key={b.id}
                        onClick={() => onViewReceipt(b)}
                        className="text-[11px] px-2 py-0.5 rounded-md bg-[#FAF2F5] text-[#7A2E4D] hover:underline cursor-pointer"
                      >
                        {b.invoiceNo} (Due {formatCurrency(b.balanceDue, cur)})
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-right mr-1">
                    <p className="text-[11px] text-[#7A6B70]">Pending Balance</p>
                    <p className="text-lg font-bold text-amber-800">
                      {formatCurrency(cust.totalDue, cur)}
                    </p>
                  </div>
                  <button
                    onClick={() => sendWhatsAppReminder(cust)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition cursor-pointer"
                    title="Send WhatsApp reminder"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Remind
                  </button>
                  <button
                    onClick={() => openPayModal(cust)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7A2E4D] text-white text-xs font-semibold hover:bg-[#62223C] transition cursor-pointer"
                  >
                    <IndianRupee className="w-3.5 h-3.5" />
                    Receive Payment
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Repayment History */}
      <div className="bg-white rounded-2xl border border-[#EFE6E2] overflow-x-auto">
        <div className="px-5 py-4 border-b border-[#EFE6E2] flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#7A2E4D]" />
          <h2 className="font-semibold text-[#2A1F24]">Recent Khata Repayments</h2>
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-[#FAF7F5] border-b border-[#EFE6E2] text-xs text-[#7A6B70] uppercase">
            <tr>
              <th className="px-5 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Mode</th>
              <th className="px-4 py-3 font-medium">Notes</th>
              <th className="px-4 py-3 font-medium text-right">Amount Received</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5EFEA]">
            {(db.khataPayments || []).length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-xs text-[#7A6B70]">
                  No repayments recorded yet.
                </td>
              </tr>
            ) : (
              db.khataPayments.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3 text-xs text-[#6B5B60]">{formatDateTime(p.date)}</td>
                  <td className="px-4 py-3 font-medium text-[#2A1F24]">{p.customerName}</td>
                  <td className="px-4 py-3 text-xs text-[#7A2E4D] font-medium">{p.paymentMode}</td>
                  <td className="px-4 py-3 text-xs text-[#6B5B60]">{p.notes || '—'}</td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-700">
                    + {formatCurrency(p.amount, cur)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Receive Payment Modal */}
      {payingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <form
            onSubmit={handlePaySubmit}
            className="bg-white rounded-2xl shadow-xl max-w-sm w-full border border-[#EFE6E2] overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#FAF7F5] border-b border-[#EFE6E2] flex items-center justify-between">
              <h3 className="font-semibold text-[#2A1F24]">Receive Khata Payment</h3>
              <button
                type="button"
                onClick={() => setPayingCustomer(null)}
                className="p-1 text-[#7A6B70] hover:bg-[#EFE6E2] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs">
                <p className="font-semibold text-[#2A1F24]">{payingCustomer.customerName}</p>
                <p className="text-amber-900 mt-0.5">
                  Pending Due: <strong>{formatCurrency(payingCustomer.totalDue, cur)}</strong>
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">
                  Amount Received ({cur})
                </label>
                <input
                  type="number"
                  min="1"
                  max={payingCustomer.totalDue}
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm font-semibold"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">Payment Mode</label>
                <select
                  value={payMode}
                  onChange={(e) => setPayMode(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[#7A6B70]">Note (optional)</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="e.g. Paid in full"
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 bg-[#FAF7F5] border-t border-[#EFE6E2] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayingCustomer(null)}
                className="px-4 py-2 rounded-xl text-xs text-[#6B5B60] hover:bg-[#EFE6E2] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-[#7A2E4D] text-white text-xs font-semibold hover:bg-[#62223C] cursor-pointer"
              >
                {submitting ? 'Saving...' : 'Confirm Payment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
