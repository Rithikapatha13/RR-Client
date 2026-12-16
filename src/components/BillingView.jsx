import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Receipt,
  User,
  Phone,
  Sparkles,
  Check,
  X,
  Camera,
} from 'lucide-react';
import { formatCurrency, getCategoryBadgeClass } from '../utils';
import { CategoryIcon3D, CATEGORY_ICONS } from './BrandAssets';
import ScanBookView from './ScanBookView';

export default function BillingView({ db, onCreateSale, onUpdateStoreInfo, notify }) {
  const cur = db.storeInfo?.currency || '₹';
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState([]);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discount, setDiscount] = useState('');
  const [taxPercent, setTaxPercent] = useState(
    String(db.storeInfo?.defaultTaxPercent ?? 0)
  );
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [amountPaidNow, setAmountPaidNow] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mobileBillOpen, setMobileBillOpen] = useState(false);
  const [scanModalOpen, setScanModalOpen] = useState(false);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.items.filter((item) => {
      const matchCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [db.items, search, selectedCategory]);

  const addToCart = (item) => {
    if (item.stock <= 0) {
      notify(`${item.name} is out of stock!`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === item.id);
      if (existing) {
        if (existing.qty >= item.stock) {
          notify(`Only ${item.stock} in stock for ${item.name}`, 'error');
          return prev;
        }
        return prev.map((c) =>
          c.itemId === item.id ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.name,
          category: item.category,
          price: item.sellPrice,
          maxStock: item.stock,
          qty: 1,
        },
      ];
    });
  };

  const updateQty = (itemId, delta) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.itemId !== itemId) return c;
          const next = c.qty + delta;
          if (next > c.maxStock) {
            notify(`Only ${c.maxStock} available in stock`, 'error');
            return c;
          }
          return { ...c, qty: next };
        })
        .filter((c) => c.qty > 0)
    );
  };

  const removeFromCart = (itemId) => {
    setCart((prev) => prev.filter((c) => c.itemId !== itemId));
  };

  const subtotal = cart.reduce((sum, c) => sum + c.price * c.qty, 0);
  const discountNum = Math.min(subtotal, Math.max(0, Number(discount) || 0));
  const taxable = Math.max(0, subtotal - discountNum);
  const taxPct = Math.max(0, Number(taxPercent) || 0);
  const taxAmount = Math.round(((taxable * taxPct) / 100) * 100) / 100;
  const grandTotal = Math.round((taxable + taxAmount) * 100) / 100;

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      notify('Add at least one item to generate a bill', 'error');
      return;
    }
    if (paymentMode === 'Credit' && !customerName.trim()) {
      notify('Please enter Customer Name for Credit / Udhaar bills', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await onCreateSale({
        customerName: customerName.trim() || 'Walk-in Customer',
        customerPhone: customerPhone.trim(),
        items: cart.map((c) => ({
          itemId: c.itemId,
          name: c.name,
          category: c.category,
          qty: c.qty,
          price: c.price,
        })),
        discount: discountNum,
        taxPercent: taxPct,
        paymentMode,
        amountPaid:
          paymentMode === 'Credit'
            ? Number(amountPaidNow) || 0
            : grandTotal,
        notes,
      });
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscount('');
      setAmountPaidNow('');
      setNotes('');
      setMobileBillOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Product Catalog for Quick Selection */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#2A1F24]">
              Billing & POS
            </h1>
            <p className="text-sm text-[#7A6B70]">
              Tap any item to add it to the customer's bill.
            </p>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setScanModalOpen(true)}
              className="btn-3d-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0"
            >
              <Camera className="w-4 h-4" />
              Scan Sales Book
            </button>
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-[#8A7A80] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item or SKU..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#E5D5D0] text-sm focus:outline-none focus:border-[#7A2E4D]"
              />
            </div>
          </div>
        </div>

        {/* Category Pills with 3D Icons */}
        <div className="flex gap-2 overflow-x-auto pb-1.5">
          {['All', ...db.categories].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 cursor-pointer ${
                selectedCategory === cat
                  ? 'btn-3d-primary text-white'
                  : 'bg-white text-[#5E4E54] border border-[#EFE4DF] hover:border-[#7A2E4D]/40 shadow-2xs'
              }`}
            >
              <span>{cat === 'All' ? '🛍️' : CATEGORY_ICONS[cat]?.emoji || '✨'}</span>
              {cat}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredItems.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl border border-[#EFE6E2] p-10 text-center text-sm text-[#7A6B70]">
              No items found matching your filter.
            </div>
          ) : (
            filteredItems.map((item) => {
              const inCart = cart.find((c) => c.itemId === item.id);
              const outOfStock = item.stock <= 0;
              return (
                <button
                  key={item.id}
                  onClick={() => addToCart(item)}
                  disabled={outOfStock}
                  className={`text-left bg-white rounded-2xl p-4 border transition flex flex-col justify-between gap-3 ${
                    outOfStock
                      ? 'opacity-55 border-[#EFE6E2] cursor-not-allowed'
                      : inCart
                      ? 'border-[#7A2E4D] ring-1 ring-[#7A2E4D]/20 shadow-xs cursor-pointer'
                      : 'border-[#EFE6E2] hover:border-[#7A2E4D]/50 hover:shadow-xs cursor-pointer'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CategoryIcon3D category={item.category} size="sm" />
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${getCategoryBadgeClass(
                            item.category
                          )}`}
                        >
                          {item.category}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#8A7A80] font-mono">
                        {item.sku}
                      </span>
                    </div>
                    <h3 className="font-semibold text-sm text-[#2A1F24] mt-2.5 leading-snug">
                      {item.name}
                    </h3>
                  </div>

                  <div className="flex items-end justify-between pt-2 border-t border-[#F5EFEA]">
                    <div>
                      <p className="text-base font-bold text-[#7A2E4D]">
                        {formatCurrency(item.sellPrice, cur)}
                      </p>
                      <p
                        className={`text-[11px] ${
                          item.stock <= item.minStock
                            ? 'text-amber-700 font-medium'
                            : 'text-[#7A6B70]'
                        }`}
                      >
                        {outOfStock ? 'Out of stock' : `${item.stock} ${item.unit} left`}
                      </p>
                    </div>
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold ${
                        inCart
                          ? 'bg-[#7A2E4D] text-white'
                          : 'bg-[#FAF2F5] text-[#7A2E4D]'
                      }`}
                    >
                      {inCart ? inCart.qty : <Plus className="w-4 h-4" />}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Customer-Friendly Live Bill (Desktop sidebar OR Mobile Popup Modal) */}
      <div
        className={
          mobileBillOpen
            ? 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 lg:static lg:inset-auto lg:z-auto lg:bg-transparent lg:backdrop-blur-none lg:p-0 lg:block lg:col-span-5 xl:col-span-4'
            : 'hidden lg:block lg:col-span-5 xl:col-span-4'
        }
      >
        <form
          onSubmit={handleCheckout}
          className="bg-white rounded-2xl border border-[#EFE6E2] shadow-2xl lg:shadow-sm overflow-hidden w-full max-w-md lg:max-w-none max-h-[90vh] lg:max-h-none flex flex-col lg:sticky lg:top-6"
        >
          <div className="px-5 py-4 bg-[#FAF2F5] border-b border-[#EFE6E2] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#7A2E4D]" />
              <h2 className="font-semibold text-[#2A1F24]">Customer Bill</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#7A2E4D] bg-white px-2.5 py-1 rounded-full border border-[#EFE6E2]">
                {cart.reduce((s, c) => s + c.qty, 0)} items
              </span>
              {mobileBillOpen && (
                <button
                  type="button"
                  onClick={() => setMobileBillOpen(false)}
                  className="lg:hidden p-1.5 rounded-lg text-[#5E4E54] hover:bg-[#EFE6E2]"
                  aria-label="Close bill popup"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="overflow-y-auto flex-1">

        {/* Customer Details */}
        <div className="p-4 border-b border-[#F5EFEA] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="relative">
            <User className="w-3.5 h-3.5 text-[#8A7A80] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer Name"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-xs focus:outline-none focus:border-[#7A2E4D]"
            />
          </div>
          <div className="relative">
            <Phone className="w-3.5 h-3.5 text-[#8A7A80] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Phone (optional)"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-xs focus:outline-none focus:border-[#7A2E4D]"
            />
          </div>
        </div>

        {/* Cart Items */}
        <div className="max-h-72 overflow-y-auto divide-y divide-[#F5EFEA] px-4">
          {cart.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#8A7A80]">
              Select items from the left to build the customer's bill.
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.itemId} className="py-3 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#2A1F24] truncate">{item.name}</p>
                  <p className="text-xs text-[#7A6B70]">
                    {formatCurrency(item.price, cur)} × {item.qty} ={' '}
                    <span className="font-semibold text-[#2A1F24]">
                      {formatCurrency(item.price * item.qty, cur)}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateQty(item.itemId, -1)}
                    className="w-7 h-7 rounded-lg bg-[#FAF7F5] border border-[#EFE6E2] flex items-center justify-center hover:bg-[#EFE6E2] cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-6 text-center text-xs font-semibold">{item.qty}</span>
                  <button
                    type="button"
                    onClick={() => updateQty(item.itemId, 1)}
                    className="w-7 h-7 rounded-lg bg-[#FAF7F5] border border-[#EFE6E2] flex items-center justify-center hover:bg-[#EFE6E2] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.itemId)}
                    className="p-1.5 text-[#8A7A80] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Totals & Payment */}
        <div className="p-4 bg-[#FAF7F5] border-t border-[#EFE6E2] space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-medium text-[#7A6B70]">
                Discount ({cur})
              </label>
              <input
                type="number"
                min="0"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                placeholder="0"
                className="w-full mt-1 px-3 py-1.5 rounded-lg bg-white border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-[#7A6B70]">GST / Tax (%)</label>
              <input
                type="number"
                min="0"
                max="28"
                step="0.5"
                value={taxPercent}
                onChange={(e) => setTaxPercent(e.target.value)}
                placeholder="0"
                className="w-full mt-1 px-3 py-1.5 rounded-lg bg-white border border-[#EFE6E2] text-sm focus:outline-none focus:border-[#7A2E4D]"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-medium text-[#7A6B70] block mb-1.5">
              Payment Mode
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {['UPI', 'Cash', 'Card', 'Credit'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setPaymentMode(mode);
                    if (mode !== 'Credit') setAmountPaidNow('');
                  }}
                  className={`py-2 rounded-xl text-xs font-semibold border transition flex items-center justify-center gap-1 cursor-pointer ${
                    paymentMode === mode
                      ? mode === 'Credit'
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-[#7A2E4D] text-white border-[#7A2E4D]'
                      : 'bg-white text-[#5E4E54] border-[#EFE6E2] hover:border-[#7A2E4D]/40'
                  }`}
                >
                  {paymentMode === mode && <Check className="w-3 h-3" />}
                  {mode === 'Credit' ? 'Udhaar' : mode}
                </button>
              ))}
            </div>
          </div>

          {paymentMode === 'Credit' && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-medium text-amber-900">
                  Paid Now ({cur}) — leave 0 for full Udhaar
                </label>
                <input
                  type="number"
                  min="0"
                  max={grandTotal}
                  value={amountPaidNow}
                  onChange={(e) => setAmountPaidNow(e.target.value)}
                  placeholder="0"
                  className="w-24 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-right"
                />
              </div>
              <div className="flex justify-between text-xs font-semibold text-amber-900">
                <span>Balance Due (Added to Khata)</span>
                <span>
                  {formatCurrency(Math.max(0, grandTotal - (Number(amountPaidNow) || 0)), cur)}
                </span>
              </div>
            </div>
          )}

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional note (e.g. Gift wrap, Alteration)"
            className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#EFE6E2] text-xs focus:outline-none focus:border-[#7A2E4D]"
          />

          <div className="pt-2 border-t border-[#E5D5D0] space-y-1 text-sm">
            <div className="flex justify-between text-[#6B5B60]">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal, cur)}</span>
            </div>
            {discountNum > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>- {formatCurrency(discountNum, cur)}</span>
              </div>
            )}
            {taxAmount > 0 && (
              <div className="flex justify-between text-[#6B5B60]">
                <span>Tax ({taxPct}%)</span>
                <span>+ {formatCurrency(taxAmount, cur)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold text-[#2A1F24] pt-1">
              <span>Grand Total</span>
              <span className="text-[#7A2E4D]">{formatCurrency(grandTotal, cur)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || cart.length === 0}
            className="w-full py-3 rounded-xl bg-[#7A2E4D] text-white font-semibold text-sm shadow-sm hover:bg-[#62223C] disabled:opacity-50 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Receipt className="w-4 h-4" />
            {submitting ? 'Generating Bill...' : 'Complete & Print Bill'}
          </button>
        </div>
          </div>
        </form>
      </div>

      {/* Mobile Floating "View Bill" Bar (opens Bill Popup) */}
      {cart.length > 0 && !mobileBillOpen && (
        <div className="lg:hidden fixed bottom-16 inset-x-3 z-20">
          <button
            type="button"
            onClick={() => setMobileBillOpen(true)}
            className="w-full py-3 px-4 rounded-2xl bg-[#7A2E4D] text-white shadow-xl flex items-center justify-between text-sm font-semibold"
          >
            <span className="flex items-center gap-2">
              <Receipt className="w-4 h-4" />
              {cart.reduce((s, c) => s + c.qty, 0)} item
              {cart.reduce((s, c) => s + c.qty, 0) === 1 ? '' : 's'} •{' '}
              {formatCurrency(grandTotal, cur)}
            </span>
            <span className="text-xs bg-white/20 px-2.5 py-1 rounded-lg">
              View Bill
            </span>
          </button>
        </div>
      )}
      {/* Scan Sales Book Popup Modal */}
      {scanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-5">
          <div className="bg-[#FAF7F5] rounded-3xl shadow-2xl max-w-4xl w-full max-h-[92vh] overflow-hidden flex flex-col border border-[#EFE4DF]">
            <div className="px-5 py-3.5 bg-white border-b border-[#EFE4DF] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 text-[#7A2E4D] font-semibold text-sm">
                <Camera className="w-4 h-4" />
                <span>Scan Sales Book (End-of-Day Photo)</span>
              </div>
              <button
                type="button"
                onClick={() => setScanModalOpen(false)}
                className="p-1.5 rounded-lg text-[#7A6B70] hover:bg-[#EFE6E2] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 sm:p-5 overflow-y-auto">
              <ScanBookView
                db={db}
                onCreateSale={async (payload) => {
                  await onCreateSale(payload);
                  setScanModalOpen(false);
                }}
                onUpdateStoreInfo={onUpdateStoreInfo}
                notify={notify}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
