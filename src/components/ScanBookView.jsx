import React, { useState, useRef } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  CheckCircle2,
  Trash2,
  Plus,
  KeyRound,
  Save,
} from 'lucide-react';
import { api } from '../api';
import { formatCurrency } from '../utils';
import { Icon3D } from './BrandAssets';

export default function ScanBookView({
  db,
  onCreateSale,
  onUpdateStoreInfo,
  notify,
}) {
  const cur = db.storeInfo?.currency || '₹';
  const fileInputRef = useRef(null);

  const [apiKey, setApiKey] = useState(db.storeInfo?.geminiApiKey || '');
  const [savingKey, setSavingKey] = useState(false);

  const [previewUrl, setPreviewUrl] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [mimeType, setMimeType] = useState('image/jpeg');

  const [scanning, setScanning] = useState(false);
  const [entries, setEntries] = useState([]);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [notes, setNotes] = useState('End-of-day sales notebook entry');
  const [committing, setCommitting] = useState(false);

  const handleSaveApiKey = async () => {
    if (!apiKey.trim()) return;
    setSavingKey(true);
    try {
      await onUpdateStoreInfo({ ...db.storeInfo, geminiApiKey: apiKey.trim() });
    } finally {
      setSavingKey(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMimeType(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setPreviewUrl(dataUrl);
      const base64 = dataUrl.split(',')[1] || '';
      setImageBase64(base64);
      setEntries([]);
    };
    reader.readAsDataURL(file);
  };

  const handleScan = async () => {
    if (!imageBase64) {
      notify('Please take or upload a notebook photo first', 'error');
      return;
    }
    setScanning(true);
    try {
      const res = await api.scanSalesBook({
        imageBase64,
        mimeType,
        apiKey: apiKey.trim() || undefined,
      });
      if (!res.entries || res.entries.length === 0) {
        notify('Could not find any sales items in that photo. Try a clearer photo.', 'error');
      } else {
        setEntries(
          res.entries.map((e) => ({
            key: `${Date.now()}-${Math.random()}`,
            itemId: e.itemId || '',
            name: e.name || e.handwrittenText || 'Custom Item',
            handwrittenText: e.handwrittenText || '',
            qty: Number(e.qty) || 1,
            price: Number(e.price) || 0,
          }))
        );
        notify(`Found ${res.entries.length} sold item${res.entries.length === 1 ? '' : 's'}! Review & confirm below.`);
      }
    } catch (err) {
      notify(err.message || 'Failed to scan photo', 'error');
    } finally {
      setScanning(false);
    }
  };

  const updateEntry = (key, patch) => {
    setEntries((prev) =>
      prev.map((row) => {
        if (row.key !== key) return row;
        const next = { ...row, ...patch };
        if (patch.itemId !== undefined && patch.itemId) {
          const inv = db.items.find((i) => i.id === patch.itemId);
          if (inv) {
            next.name = inv.name;
            next.price = inv.sellPrice;
          }
        }
        return next;
      })
    );
  };

  const removeEntry = (key) => {
    setEntries((prev) => prev.filter((r) => r.key !== key));
  };

  const addManualRow = () => {
    const first = db.items[0];
    setEntries((prev) => [
      ...prev,
      {
        key: `${Date.now()}-${Math.random()}`,
        itemId: first?.id || '',
        name: first?.name || 'Custom Item',
        handwrittenText: 'Added manually',
        qty: 1,
        price: first?.sellPrice || 0,
      },
    ]);
  };

  const totalAmount = entries.reduce(
    (sum, e) => sum + (Number(e.qty) || 0) * (Number(e.price) || 0),
    0
  );

  const handleConfirmDeduct = async () => {
    const valid = entries.filter((e) => Number(e.qty) > 0);
    if (valid.length === 0) {
      notify('No items to deduct', 'error');
      return;
    }
    setCommitting(true);
    try {
      await onCreateSale({
        customerName: 'Daily Sales Book',
        customerPhone: '',
        items: valid.map((e) => {
          const inv = db.items.find((i) => i.id === e.itemId);
          return {
            itemId: e.itemId || null,
            name: e.name,
            category: inv?.category || 'General',
            qty: Number(e.qty),
            price: Number(e.price) || 0,
          };
        }),
        discount: 0,
        taxPercent: 0,
        paymentMode,
        notes,
      });
      setEntries([]);
      setPreviewUrl('');
      setImageBase64('');
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="card-3d rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-white via-white to-[#FDF2F6]">
        <div className="flex items-center gap-3.5">
          <Icon3D icon={Camera} tone="plum" size="md" />
          <div>
            <h1 className="font-display text-2xl font-bold text-[#2A1F24]">
              Scan Sales Book (End-of-Day Photo)
            </h1>
            <p className="text-sm text-[#7A6B70] mt-0.5">
              Snap a photo of your handwritten sales notebook — AI reads it and deducts all sold stock automatically!
            </p>
          </div>
        </div>
      </div>

      {/* Gemini API Key Bar */}
      <div className="card-3d rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#7A2E4D] shrink-0">
          <KeyRound className="w-4 h-4" />
          <span>Gemini API Key</span>
        </div>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="Paste your free key from aistudio.google.com (saved once)"
          className="flex-1 px-3.5 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-xs focus:outline-none focus:border-[#7A2E4D]"
        />
        <button
          type="button"
          onClick={handleSaveApiKey}
          disabled={savingKey || !apiKey.trim()}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAF2F5] text-[#7A2E4D] text-xs font-semibold hover:bg-[#F3E2E9] disabled:opacity-50 cursor-pointer shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          {savingKey ? 'Saving...' : 'Save Key'}
        </button>
      </div>

      {/* Photo Upload + Preview */}
      <div className="card-3d rounded-2xl p-5 space-y-4">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="flex flex-col sm:flex-row items-center gap-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FAF2F5] text-[#7A2E4D] border border-dashed border-[#7A2E4D]/40 text-sm font-semibold hover:bg-[#F3E2E9] transition cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            {previewUrl ? 'Change Notebook Photo' : 'Take / Upload Notebook Photo'}
          </button>

          {previewUrl && (
            <button
              type="button"
              onClick={handleScan}
              disabled={scanning}
              className="btn-3d-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {scanning ? 'Reading Handwriting...' : 'Read Handwriting with AI'}
            </button>
          )}
        </div>

        {previewUrl && (
          <div className="rounded-xl overflow-hidden border border-[#EFE6E2] bg-[#FAF7F5] max-h-72 flex items-center justify-center">
            <img
              src={previewUrl}
              alt="Sales notebook preview"
              className="max-h-72 object-contain"
            />
          </div>
        )}
      </div>

      {/* Review & Confirm Extracted Sales */}
      {entries.length > 0 && (
        <div className="card-3d rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EFE6E2] flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-[#2A1F24]">
                Review Detected Sales ({entries.length} items)
              </h2>
              <p className="text-xs text-[#7A6B70]">
                Check the matched stock items & quantities, then tap Confirm & Deduct Stock.
              </p>
            </div>
            <button
              type="button"
              onClick={addManualRow}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF2F5] text-[#7A2E4D] text-xs font-semibold hover:bg-[#F3E2E9] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Row
            </button>
          </div>

          <div className="divide-y divide-[#F5EFEA] p-4 space-y-3">
            {entries.map((row) => (
              <div
                key={row.key}
                className="pt-3 first:pt-0 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
              >
                <div className="md:col-span-5">
                  <label className="text-[11px] font-medium text-[#7A6B70]">
                    Notebook: <span className="text-[#2A1F24] italic">"{row.handwrittenText}"</span>
                  </label>
                  <select
                    value={row.itemId}
                    onChange={(e) => updateEntry(row.key, { itemId: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
                  >
                    <option value="">Custom Item ({row.name})</option>
                    {db.items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.category}) — {item.stock} left
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="text-[11px] font-medium text-[#7A6B70]">Qty Sold</label>
                  <input
                    type="number"
                    min="1"
                    value={row.qty}
                    onChange={(e) => updateEntry(row.key, { qty: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm font-semibold"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-[11px] font-medium text-[#7A6B70]">Rate ({cur})</label>
                  <input
                    type="number"
                    min="0"
                    value={row.price}
                    onChange={(e) => updateEntry(row.key, { price: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
                  />
                </div>

                <div className="md:col-span-2 text-right pb-2 font-bold text-[#2A1F24]">
                  {formatCurrency((Number(row.qty) || 0) * (Number(row.price) || 0), cur)}
                </div>

                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeEntry(row.key)}
                    className="p-2 text-[#8A7A80] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="px-5 py-4 bg-[#FAF7F5] border-t border-[#EFE6E2] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white border border-[#EFE6E2] text-xs font-medium"
              >
                <option value="Cash">Mode: Cash</option>
                <option value="UPI">Mode: UPI</option>
                <option value="Card">Mode: Card</option>
              </select>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white border border-[#EFE6E2] text-xs w-56"
              />
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-[11px] text-[#7A6B70]">Total Day Sales</p>
                <p className="text-lg font-bold text-[#7A2E4D]">
                  {formatCurrency(totalAmount, cur)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleConfirmDeduct}
                disabled={committing}
                className="btn-3d-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {committing ? 'Saving...' : 'Confirm & Deduct Stock'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
