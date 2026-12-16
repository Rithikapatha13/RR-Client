import React, { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard,
  Receipt,
  Package,
  PackagePlus,
  AlertTriangle,
  BookOpen,
  Settings,
  Sparkles,
  Menu,
  X,
  Users,
  Truck,
} from 'lucide-react';
import { api } from './api';
import DashboardView from './components/DashboardView';
import BillingView from './components/BillingView';
import InventoryView from './components/InventoryView';
import StockInView from './components/StockInView';
import ReorderView from './components/ReorderView';
import AccountsView from './components/AccountsView';
import KhataView from './components/KhataView';
import SuppliersView from './components/SuppliersView';
import SettingsView from './components/SettingsView';
import ReceiptModal from './components/ReceiptModal';
import { RRLogo } from './components/BrandAssets';

export default function App() {
  const [db, setDb] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const data = await api.bootstrap();
      setDb(data);
    } catch (err) {
      notify(err.message || 'Could not connect to store server', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const lowStockCount = db ? db.items.filter((i) => i.stock <= i.minStock).length : 0;
  const pendingKhataCount = db
    ? new Set(
        db.sales
          .filter((s) => (Number(s.balanceDue) || 0) > 0)
          .map((s) => s.customerName.trim().toLowerCase())
      ).size
    : 0;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'billing', label: 'Billing / POS', icon: Receipt },
    { id: 'stock-in', label: 'Quick Stock-In', icon: PackagePlus },
    { id: 'inventory', label: 'Inventory', icon: Package },
    {
      id: 'reorder',
      label: 'Items to Order',
      icon: AlertTriangle,
      badge: lowStockCount > 0 ? lowStockCount : null,
    },
    {
      id: 'khata',
      label: 'Customer Khata',
      icon: Users,
      badge: pendingKhataCount > 0 ? pendingKhataCount : null,
    },
    { id: 'suppliers', label: 'Suppliers', icon: Truck },
    { id: 'accounts', label: 'Accounts', icon: BookOpen },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleCreateSale = async (payload) => {
    const res = await api.createSale(payload);
    setDb((prev) => ({
      ...prev,
      sales: [res.sale, ...prev.sales],
      items: res.items,
    }));
    setActiveReceipt(res.sale);
    notify(`Bill ${res.sale.invoiceNo} created!`);
  };

  const handleUpdateSale = async (id, payload) => {
    const res = await api.updateSale(id, payload);
    setDb((prev) => ({
      ...prev,
      sales: prev.sales.map((s) => (s.id === id ? res.sale : s)),
      items: res.items,
    }));
    setActiveReceipt(res.sale);
    notify(`Bill ${res.sale.invoiceNo} updated & stock adjusted!`);
  };

  const handleDeleteSale = async (id) => {
    const res = await api.deleteSale(id);
    setDb((prev) => ({
      ...prev,
      sales: prev.sales.filter((s) => s.id !== id),
      items: res.items || prev.items,
    }));
    notify('Bill deleted & items returned to stock');
  };

  const handleStockIn = async (payload) => {
    const res = await api.stockIn(payload);
    setDb((prev) => ({
      ...prev,
      items: res.items,
      expenses: res.expenses,
      stockLogs: [res.stockLog, ...prev.stockLogs],
    }));
    notify('Stock updated successfully!');
  };

  const handleCreateItem = async (item) => {
    const created = await api.createItem(item);
    setDb((prev) => ({ ...prev, items: [created, ...prev.items] }));
    notify(`Added "${created.name}" to inventory`);
  };

  const handleUpdateItem = async (id, patch) => {
    const updated = await api.updateItem(id, patch);
    setDb((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.id === id ? updated : i)),
    }));
    notify(`Updated "${updated.name}"`);
  };

  const handleDeleteItem = async (id) => {
    await api.deleteItem(id);
    setDb((prev) => ({ ...prev, items: prev.items.filter((i) => i.id !== id) }));
    notify('Item removed');
  };

  const handleBulkImport = async (items) => {
    const res = await api.bulkImportItems({ items, mode: 'merge' });
    setDb((prev) => ({
      ...prev,
      items: res.items,
      categories: res.categories,
    }));
    notify(
      `Excel imported! ${res.addedCount} new item${res.addedCount === 1 ? '' : 's'} added, ${res.updatedCount} restocked.`
    );
  };

  const handleCreateExpense = async (payload) => {
    const exp = await api.createExpense(payload);
    setDb((prev) => ({ ...prev, expenses: [exp, ...prev.expenses] }));
    notify('Expense recorded');
  };

  const handleDeleteExpense = async (id) => {
    await api.deleteExpense(id);
    setDb((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
    notify('Expense deleted');
  };

  const handlePayKhata = async (payload) => {
    const res = await api.payKhata(payload);
    setDb((prev) => ({
      ...prev,
      sales: res.sales,
      khataPayments: res.khataPayments,
    }));
    notify(`Khata payment received from ${payload.customerName}!`);
  };

  const handlePaySupplier = async (payload) => {
    const res = await api.paySupplier(payload);
    setDb((prev) => ({
      ...prev,
      supplierPayments: res.supplierPayments,
      expenses: res.expenses,
    }));
    notify(`Supplier payment recorded for ${payload.supplier}`);
  };

  const handleSaveDailyClosing = async (payload) => {
    const res = await api.saveDailyClosing(payload);
    setDb((prev) => ({ ...prev, dailyClosings: res.dailyClosings }));
    notify(`Daily closing saved for ${payload.date}`);
  };

  const handleUpdateStoreInfo = async (info) => {
    const updated = await api.updateStoreInfo(info);
    setDb((prev) => ({ ...prev, storeInfo: updated }));
    notify('Store details saved');
  };

  const handleAddCategory = async (name) => {
    const categories = await api.addCategory(name);
    setDb((prev) => ({ ...prev, categories }));
    notify(`Category "${name}" added`);
  };

  const handleResetData = async () => {
    const fresh = await api.resetData();
    setDb(fresh);
    notify('All data cleared');
  };

  if (loading || !db) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F5] text-[#7A2E4D]">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <Sparkles className="w-5 h-5 animate-pulse" />
          Loading store workspace...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#FAF7F5] text-[#2A1F24]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col w-64 bg-white/95 backdrop-blur-sm border-r border-[#EFE4DF] shrink-0 sticky top-0 h-screen shadow-xs">
        <div className="px-5 py-5 border-b border-[#EFE4DF] flex items-center gap-3">
          <RRLogo size="md" />
          <div className="min-w-0">
            <span className="font-display text-lg font-bold tracking-tight text-[#2A1F24] block truncate">
              {db.storeInfo?.name || 'RR FASHIONS'}
            </span>
            <p className="text-[11px] text-[#8A7A80] truncate">
              Billing • Stock • Accounts
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#7A2E4D] text-white shadow-2xs'
                    : 'text-[#5E4E54] hover:bg-[#FAF2F5] hover:text-[#7A2E4D]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.badge && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#EFE6E2] text-[11px] text-[#8A7A80]">
          Local database saved automatically.
        </div>
      </aside>

      {/* Mobile Top Bar & Drawer */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden bg-white/95 backdrop-blur-sm border-b border-[#EFE4DF] px-4 py-2.5 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2.5">
            <RRLogo size="sm" />
            <span className="font-display font-bold text-base text-[#2A1F24]">
              {db.storeInfo?.name || 'RR FASHIONS'}
            </span>
          </div>
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="p-2 rounded-lg text-[#5E4E54] hover:bg-[#FAF2F5]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 w-72 max-w-[82vw] bg-white h-full shadow-2xl flex flex-col">
              <div className="px-5 py-4 border-b border-[#EFE6E2] flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#7A2E4D]">
                  <Sparkles className="w-4 h-4" />
                  <span className="font-display font-bold text-base">
                    {db.storeInfo?.name || 'RR FASHIONS'}
                  </span>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-[#5E4E54] hover:bg-[#FAF2F5]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                        active
                          ? 'bg-[#7A2E4D] text-white'
                          : 'text-[#5E4E54] hover:bg-[#FAF2F5]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </span>
                      {item.badge && (
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 pb-24 md:pb-7 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              db={db}
              onNavigate={setActiveTab}
              onViewReceipt={setActiveReceipt}
              notify={notify}
            />
          )}
          {activeTab === 'billing' && (
            <BillingView
              db={db}
              onCreateSale={handleCreateSale}
              onUpdateStoreInfo={handleUpdateStoreInfo}
              notify={notify}
            />
          )}
          {activeTab === 'stock-in' && (
            <StockInView
              db={db}
              onStockIn={handleStockIn}
              onBulkImport={handleBulkImport}
              notify={notify}
            />
          )}
          {activeTab === 'inventory' && (
            <InventoryView
              db={db}
              onCreateItem={handleCreateItem}
              onUpdateItem={handleUpdateItem}
              onDeleteItem={handleDeleteItem}
              onBulkImport={handleBulkImport}
              notify={notify}
            />
          )}
          {activeTab === 'reorder' && (
            <ReorderView db={db} onNavigate={setActiveTab} notify={notify} />
          )}
          {activeTab === 'khata' && (
            <KhataView
              db={db}
              onPayKhata={handlePayKhata}
              onViewReceipt={setActiveReceipt}
            />
          )}
          {activeTab === 'suppliers' && (
            <SuppliersView db={db} onPaySupplier={handlePaySupplier} />
          )}
          {activeTab === 'accounts' && (
            <AccountsView
              db={db}
              onCreateExpense={handleCreateExpense}
              onDeleteExpense={handleDeleteExpense}
              onSaveDailyClosing={handleSaveDailyClosing}
              onViewReceipt={setActiveReceipt}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsView
              db={db}
              onUpdateStoreInfo={handleUpdateStoreInfo}
              onAddCategory={handleAddCategory}
              onResetData={handleResetData}
            />
          )}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#EFE6E2] px-2 py-1.5 grid grid-cols-5 gap-1 shadow-lg">
          {[
            { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
            { id: 'billing', label: 'Billing', icon: Receipt },
            { id: 'stock-in', label: 'Stock-In', icon: PackagePlus },
            { id: 'accounts', label: 'Accounts', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-medium transition ${
                  active ? 'text-[#7A2E4D] bg-[#FAF2F5]' : 'text-[#7A6B70]'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                {tab.label}
              </button>
            );
          })}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-medium text-[#7A6B70]"
          >
            <Menu className="w-4 h-4 mb-0.5" />
            More
          </button>
        </nav>
      </div>

      {/* Customer Bill / Receipt Modal */}
      <ReceiptModal
        sale={activeReceipt}
        storeInfo={db.storeInfo}
        onClose={() => setActiveReceipt(null)}
        onUpdateSale={handleUpdateSale}
        onDeleteSale={handleDeleteSale}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white transition ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-[#2A1F24]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
