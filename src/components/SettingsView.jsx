import React, { useState } from 'react';
import { Save, Download, Trash2, Plus } from 'lucide-react';

export default function SettingsView({
  db,
  onUpdateStoreInfo,
  onAddCategory,
  onResetData,
}) {
  const [info, setInfo] = useState(db.storeInfo);
  const [newCat, setNewCat] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    await onUpdateStoreInfo(info);
  };

  const handleAddCat = async (e) => {
    e.preventDefault();
    if (!newCat.trim()) return;
    await onAddCategory(newCat.trim());
    setNewCat('');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fancy-store-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#2A1F24]">Store Settings</h1>
        <p className="text-sm text-[#7A6B70]">
          Customize your boutique details shown on customer bills, manage categories, or export a backup.
        </p>
      </div>

      {/* Store Details */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl p-6 border border-[#EFE6E2] space-y-4"
      >
        <h2 className="font-semibold text-[#2A1F24]">Store Profile & Receipt Header</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#7A6B70]">Store Name</label>
            <input
              type="text"
              value={info.name || ''}
              onChange={(e) => setInfo({ ...info, name: e.target.value })}
              className="w-full mt-1 px-3.5 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#7A6B70]">Tagline</label>
            <input
              type="text"
              value={info.tagline || ''}
              onChange={(e) => setInfo({ ...info, tagline: e.target.value })}
              className="w-full mt-1 px-3.5 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#7A6B70]">Phone Number</label>
            <input
              type="text"
              value={info.phone || ''}
              onChange={(e) => setInfo({ ...info, phone: e.target.value })}
              className="w-full mt-1 px-3.5 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#7A6B70]">GSTIN (optional)</label>
            <input
              type="text"
              value={info.gstNumber || ''}
              onChange={(e) => setInfo({ ...info, gstNumber: e.target.value })}
              className="w-full mt-1 px-3.5 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#7A6B70]">Address</label>
            <input
              type="text"
              value={info.address || ''}
              onChange={(e) => setInfo({ ...info, address: e.target.value })}
              className="w-full mt-1 px-3.5 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7A2E4D] text-white text-sm font-semibold hover:bg-[#62223C] cursor-pointer"
        >
          <Save className="w-4 h-4" />
          Save Store Details
        </button>
      </form>

      {/* Categories */}
      <div className="bg-white rounded-2xl p-6 border border-[#EFE6E2] space-y-4">
        <h2 className="font-semibold text-[#2A1F24]">Product Categories</h2>
        <div className="flex flex-wrap gap-2">
          {db.categories.map((cat) => (
            <span
              key={cat}
              className="px-3 py-1 rounded-full bg-[#FAF2F5] text-[#7A2E4D] text-xs font-medium border border-[#EFE6E2]"
            >
              {cat}
            </span>
          ))}
        </div>
        <form onSubmit={handleAddCat} className="flex gap-2 max-w-sm">
          <input
            type="text"
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            placeholder="Add new category (e.g. Perfumes)"
            className="flex-1 px-3 py-2 rounded-xl bg-[#FAF7F5] border border-[#EFE6E2] text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#7A2E4D] text-white text-sm font-medium hover:bg-[#62223C] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </form>
      </div>

      {/* Backup & Reset */}
      <div className="bg-white rounded-2xl p-6 border border-[#EFE6E2] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold text-[#2A1F24]">Data Backup & Reset</h2>
          <p className="text-xs text-[#7A6B70]">
            Download a JSON backup of your store data, or clear sample data to start fresh.
          </p>
        </div>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FAF7F5] border border-[#E5D5D0] text-sm font-medium text-[#2A1F24] hover:bg-[#EFE6E2] cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#7A2E4D]" />
            Export Backup
          </button>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Clear all sample items, bills, and expenses to start fresh? This cannot be undone.'
                )
              ) {
                onResetData();
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 border border-red-200 text-sm font-medium text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Clear All Data
          </button>
        </div>
      </div>
    </div>
  );
}
