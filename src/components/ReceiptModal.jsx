import React, { useState, useEffect } from 'react';
import {
  Printer,
  X,
  CheckCircle2,
  Sparkles,
  Pencil,
  Trash2,
  Plus,
  Minus,
  Save,
  MessageCircle,
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '../utils';
import { generateReceiptPngBlob } from '../utils/receiptImage';

export default function ReceiptModal({
  sale,
  storeInfo,
  onClose,
  onUpdateSale,
  onDeleteSale,
}) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [items, setItems] = useState([]);
  const [discount, setDiscount] = useState('0');
  const [taxPercent, setTaxPercent] = useState('0');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (sale) {
      setEditing(false);
      setCustomerName(sale.customerName || '');
      setCustomerPhone(sale.customerPhone || '');
      setItems(sale.items.map((i) => ({ ...i })));
      setDiscount(String(sale.discount || 0));
      setTaxPercent(String(sale.taxPercent || 0));
      setPaymentMode(sale.paymentMode || 'UPI');
      setNotes(sale.notes || '');
    }
  }, [sale]);

  if (!sale) return null;
  const cur = storeInfo?.currency || '₹';

  const updateItemQty = (index, delta) => {
    setItems((prev) =>
      prev
        .map((item, idx) =>
          idx === index ? { ...item, qty: item.qty + delta } : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const removeItem = (index) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const editSubtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const editDiscount = Math.min(editSubtotal, Math.max(0, Number(discount) || 0));
  const editTaxable = Math.max(0, editSubtotal - editDiscount);
  const editTaxPct = Math.max(0, Number(taxPercent) || 0);
  const editTaxAmt = Math.round(((editTaxable * editTaxPct) / 100) * 100) / 100;
  const editGrandTotal = Math.round((editTaxable + editTaxAmt) * 100) / 100;

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      if (window.confirm('No items left in this bill. Delete the entire bill instead?')) {
        await onDeleteSale(sale.id);
        onClose();
      }
      return;
    }
    setSaving(true);
    try {
      await onUpdateSale(sale.id, {
        customerName,
        customerPhone,
        items,
        discount: editDiscount,
        taxPercent: editTaxPct,
        paymentMode,
        notes,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (
      window.confirm(
        `Cancel & delete bill ${sale.invoiceNo}? All items will be automatically returned to stock.`
      )
    ) {
      await onDeleteSale(sale.id);
      onClose();
    }
  };

  const handleShareWhatsApp = async () => {
    try {
      const blob = await generateReceiptPngBlob(sale, storeInfo);
      const fileName = `${(storeInfo?.name || 'RR-FASHIONS').replace(/\s+/g, '-')}-${sale.invoiceNo}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      // 1. Mobile: Native Share Sheet (pick WhatsApp -> sends the exact Receipt Image!)
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${storeInfo?.name || 'RR FASHIONS'} — Bill ${sale.invoiceNo}`,
          files: [file],
        });
        return;
      }

      // 2. Desktop: Copy Receipt Image to clipboard + download PNG + open customer WhatsApp chat
      let copied = false;
      if (navigator.clipboard && window.ClipboardItem) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          copied = true;
        } catch {
          copied = false;
        }
      }

      // Also download the PNG so they always have it handy
      const urlObj = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = urlObj;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(urlObj);

      const digits = String(sale.customerPhone || '').replace(/\D/g, '');
      const waPhone = digits.length === 10 ? `91${digits}` : digits;
      const waUrl = waPhone ? `https://wa.me/${waPhone}` : 'https://web.whatsapp.com/';
      window.open(waUrl, '_blank', 'noopener,noreferrer');

      if (copied) {
        alert(
          'Receipt image copied & downloaded! Just press Ctrl + V in the WhatsApp chat to send the receipt image.'
        );
      }
    } catch (err) {
      console.error('Failed to share receipt image:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-[#EFE6E2] flex flex-col max-h-[90vh]">
        {/* Top Action Bar */}
        <div className="px-4 py-3 bg-[#FAF7F5] border-b border-[#EFE6E2] no-print space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-emerald-700 font-medium text-xs sm:text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{editing ? `Editing ${sale.invoiceNo}` : `Bill ${sale.invoiceNo}`}</span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#7A6B70] hover:bg-[#EFE6E2] transition cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {!editing && (
            <div className="flex flex-wrap items-center gap-1.5">
              {onUpdateSale && (
                <button
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E5D5D0] text-[#2A1F24] text-xs font-medium hover:bg-[#FAF2F5] transition cursor-pointer"
                  title="Modify items or discount"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#7A2E4D]" />
                  Edit
                </button>
              )}
              {onDeleteSale && (
                <button
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E5D5D0] text-red-600 text-xs font-medium hover:bg-red-50 transition cursor-pointer"
                  title="Cancel & delete bill"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
              <button
                onClick={handleShareWhatsApp}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 transition cursor-pointer"
                title="Send bill on WhatsApp"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7A2E4D] text-white text-xs font-medium hover:bg-[#62223C] transition cursor-pointer ml-auto"
              >
                <Printer className="w-3.5 h-3.5" />
                Print
              </button>
            </div>
          )}
        </div>

        {/* EDIT MODE */}
        {editing ? (
          <form onSubmit={handleSaveEdit} className="p-5 overflow-y-auto space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-medium text-[#7A6B70]">Customer Name</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full mt-1 px-3 py-1.5 rounded-lg bg-[#FAF7F5] border border-[#EFE6E2] text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#7A6B70]">Phone</label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full mt-1 px-3 py-1.5 rounded-lg bg-[#FAF7F5] border border-[#EFE6E2] text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-medium text-[#7A6B70] block mb-1.5">
                Bill Items (adjust qty or remove)
              </label>
              <div className="divide-y divide-[#F5EFEA] border border-[#EFE6E2] rounded-xl px-3">
                {items.length === 0 ? (
                  <p className="py-4 text-center text-xs text-red-600">
                    All items removed. Save to delete bill.
                  </p>
                ) : (
                  items.map((item, idx) => (
                    <div key={idx} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#2A1F24] truncate">{item.name}</p>
                        <p className="text-[11px] text-[#7A6B70]">
                          {formatCurrency(item.price, cur)} × {item.qty} ={' '}
                          {formatCurrency(item.price * item.qty, cur)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateItemQty(idx, -1)}
                          className="w-6 h-6 rounded-md bg-[#FAF7F5] border border-[#EFE6E2] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-semibold">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateItemQty(idx, 1)}
                          className="w-6 h-6 rounded-md bg-[#FAF7F5] border border-[#EFE6E2] flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          className="p-1 text-[#8A7A80] hover:text-red-600 cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] font-medium text-[#7A6B70]">
                  Discount ({cur})
                </label>
                <input
                  type="number"
                  min="0"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-[#FAF7F5] border border-[#EFE6E2] text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#7A6B70]">Tax (%)</label>
                <input
                  type="number"
                  min="0"
                  max="28"
                  step="0.5"
                  value={taxPercent}
                  onChange={(e) => setTaxPercent(e.target.value)}
                  className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-[#FAF7F5] border border-[#EFE6E2] text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#7A6B70]">Mode</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full mt-1 px-2 py-1.5 rounded-lg bg-[#FAF7F5] border border-[#EFE6E2] text-xs"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                </select>
              </div>
            </div>

            <div className="bg-[#FAF7F5] rounded-xl p-3 border border-[#EFE6E2] space-y-1 text-xs">
              <div className="flex justify-between text-[#6B5B60]">
                <span>Subtotal</span>
                <span>{formatCurrency(editSubtotal, cur)}</span>
              </div>
              {editDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>- {formatCurrency(editDiscount, cur)}</span>
                </div>
              )}
              {editTaxAmt > 0 && (
                <div className="flex justify-between text-[#6B5B60]">
                  <span>Tax ({editTaxPct}%)</span>
                  <span>+ {formatCurrency(editTaxAmt, cur)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-[#7A2E4D] pt-1 border-t border-[#E5D5D0]">
                <span>Updated Total</span>
                <span>{formatCurrency(editGrandTotal, cur)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-[#6B5B60] hover:bg-[#EFE6E2] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7A2E4D] text-white text-xs font-semibold hover:bg-[#62223C] disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        ) : (
          /* PRINTABLE RECEIPT VIEW */
          <div id="printable-receipt" className="p-6 overflow-y-auto text-[#2A1F24]">
            <div className="text-center border-b border-dashed border-[#DFD2CE] pb-4 mb-4">
              <div className="inline-flex items-center justify-center gap-1.5 text-[#7A2E4D] mb-1">
                <Sparkles className="w-4 h-4" />
                <h2 className="font-display text-xl font-bold tracking-tight">
                  {storeInfo?.name || 'RR FASHIONS'}
                </h2>
              </div>
              {storeInfo?.tagline && (
                <p className="text-[11px] text-[#7A6B70]">{storeInfo.tagline}</p>
              )}
              <p className="text-xs text-[#6B5B60] mt-1">
                {storeInfo?.address}
                {storeInfo?.phone ? ` • ${storeInfo.phone}` : ''}
              </p>
              {storeInfo?.gstNumber && (
                <p className="text-[11px] text-[#7A6B70] mt-0.5">GSTIN: {storeInfo.gstNumber}</p>
              )}
            </div>

            <div className="flex justify-between text-xs text-[#5E4E54] mb-4">
              <div>
                <p className="font-semibold text-[#2A1F24]">Bill No: {sale.invoiceNo}</p>
                <p>{formatDateTime(sale.date)}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-[#2A1F24]">{sale.customerName}</p>
                {sale.customerPhone && <p>{sale.customerPhone}</p>}
                <p className="text-[11px] text-[#7A2E4D] font-medium">
                  Paid via {sale.paymentMode}
                </p>
              </div>
            </div>

            <table className="w-full text-xs mb-4">
              <thead>
                <tr className="border-y border-[#EFE6E2] text-[#7A6B70]">
                  <th className="py-2 text-left font-medium">Item</th>
                  <th className="py-2 text-center font-medium">Qty</th>
                  <th className="py-2 text-right font-medium">Rate</th>
                  <th className="py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EFEA]">
                {sale.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-2 pr-2">
                      <div className="font-medium text-[#2A1F24]">{item.name}</div>
                      <div className="text-[10px] text-[#8A7A80]">{item.category}</div>
                    </td>
                    <td className="py-2 text-center">{item.qty}</td>
                    <td className="py-2 text-right">{formatCurrency(item.price, cur)}</td>
                    <td className="py-2 text-right font-medium">
                      {formatCurrency(item.total, cur)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t border-dashed border-[#DFD2CE] pt-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-[#6B5B60]">
                <span>Subtotal</span>
                <span>{formatCurrency(sale.subtotal, cur)}</span>
              </div>
              {sale.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount / Savings</span>
                  <span>- {formatCurrency(sale.discount, cur)}</span>
                </div>
              )}
              {sale.taxAmount > 0 && (
                <div className="flex justify-between text-[#6B5B60]">
                  <span>GST / Tax ({sale.taxPercent}%)</span>
                  <span>+ {formatCurrency(sale.taxAmount, cur)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-[#2A1F24] pt-2 border-t border-[#EFE6E2]">
                <span>{sale.balanceDue > 0 ? 'Bill Total' : 'Total Paid'}</span>
                <span className="text-[#7A2E4D]">{formatCurrency(sale.grandTotal, cur)}</span>
              </div>
              {sale.balanceDue > 0 && (
                <>
                  <div className="flex justify-between text-xs text-emerald-700 font-medium">
                    <span>Amount Paid</span>
                    <span>{formatCurrency(sale.amountPaid || 0, cur)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-amber-800 font-bold bg-amber-50 px-2.5 py-1.5 rounded-lg">
                    <span>Balance Due (Udhaar / Khata)</span>
                    <span>{formatCurrency(sale.balanceDue, cur)}</span>
                  </div>
                </>
              )}
            </div>

            {sale.notes && (
              <p className="mt-3 text-xs text-[#7A6B70] bg-[#FAF7F5] p-2.5 rounded-lg">
                Note: {sale.notes}
              </p>
            )}

            <div className="mt-6 text-center text-xs text-[#8A7A80] border-t border-dashed border-[#DFD2CE] pt-3">
              <p className="font-medium text-[#5E4E54]">Thank you for shopping with us!</p>
              <p className="text-[11px] mt-0.5">
                Visit again for the latest ladies' fashion & accessories.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
