const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api`
  : '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  bootstrap: () => request('/bootstrap'),
  updateStoreInfo: (data) => request('/store-info', { method: 'PUT', body: JSON.stringify(data) }),
  addCategory: (name) => request('/categories', { method: 'POST', body: JSON.stringify({ name }) }),

  createItem: (item) => request('/items', { method: 'POST', body: JSON.stringify(item) }),
  updateItem: (id, item) => request(`/items/${id}`, { method: 'PUT', body: JSON.stringify(item) }),
  deleteItem: (id) => request(`/items/${id}`, { method: 'DELETE' }),
  bulkImportItems: (payload) =>
    request('/items/bulk-import', { method: 'POST', body: JSON.stringify(payload) }),

  stockIn: (payload) => request('/stock-in', { method: 'POST', body: JSON.stringify(payload) }),

  createSale: (payload) => request('/sales', { method: 'POST', body: JSON.stringify(payload) }),
  updateSale: (id, payload) =>
    request(`/sales/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteSale: (id) => request(`/sales/${id}`, { method: 'DELETE' }),

  createExpense: (payload) => request('/expenses', { method: 'POST', body: JSON.stringify(payload) }),
  deleteExpense: (id) => request(`/expenses/${id}`, { method: 'DELETE' }),

  payKhata: (payload) => request('/khata/pay', { method: 'POST', body: JSON.stringify(payload) }),
  paySupplier: (payload) => request('/suppliers/pay', { method: 'POST', body: JSON.stringify(payload) }),
  saveDailyClosing: (payload) =>
    request('/daily-closings', { method: 'POST', body: JSON.stringify(payload) }),
  scanSalesBook: (payload) =>
    request('/scan-sales-book', { method: 'POST', body: JSON.stringify(payload) }),

  resetData: () => request('/reset-data', { method: 'POST' }),
};
