import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  Database,
  Download,
  Minus,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useTelemetry } from '../engine/telemetryStore';
import type { InventoryItem } from '../types/telemetry';

const CATEGORIES = [
  'Hardware',
  'Sensors',
  'Consumables',
  'Networking',
  'Cabling',
  'Packaging',
  'Storage',
  'RF Hardware',
  'Power',
  'Facility',
];

const ZONES = ['Moving Cart', 'Steel Rack', 'Dock Door 01', 'Staging Bay', 'Cold Storage'];

export const InventoryView: React.FC = () => {
  const {
    inventory,
    totes,
    dbHealth,
    refreshInventory,
    refreshDbHealth,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
  } = useTelemetry();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [refreshing, setRefreshing] = useState(false);

  // Add/Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Hardware');
  const [toteId, setToteId] = useState('TOTE-001');
  const [epc, setEpc] = useState('EPC1234');
  const [quantity, setQuantity] = useState(25);
  const [minThreshold, setMinThreshold] = useState(10);
  const [zone, setZone] = useState('Steel Rack');
  const [unitPrice, setUnitPrice] = useState(49.5);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== 'All' && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.sku.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.toteId.toLowerCase().includes(q) ||
        item.epc.toLowerCase().includes(q) ||
        item.zone.toLowerCase().includes(q)
      );
    });
  }, [inventory, search, categoryFilter, statusFilter]);

  const totalUnits = useMemo(
    () => inventory.reduce((sum, item) => sum + item.quantity, 0),
    [inventory]
  );
  const lowOrOutCount = useMemo(
    () =>
      inventory.filter(
        (i) => i.status === 'Low Stock' || i.status === 'Out of Stock'
      ).length,
    [inventory]
  );
  const totalValue = useMemo(
    () =>
      inventory.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
    [inventory]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshInventory(), refreshDbHealth()]);
    setRefreshing(false);
  };

  const openAddModal = () => {
    setEditingItem(null);
    const nextIdx = inventory.length + 1001;
    const defaultTote = totes[0];
    setSku(`SKU-${nextIdx}`);
    setName('');
    setCategory('Hardware');
    setToteId(defaultTote?.toteId ?? 'TOTE-001');
    setEpc(defaultTote?.epc ?? 'EPC1234');
    setQuantity(20);
    setMinThreshold(10);
    setZone('Steel Rack');
    setUnitPrice(25.0);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: InventoryItem) => {
    setEditingItem(item);
    setSku(item.sku);
    setName(item.name);
    setCategory(item.category);
    setToteId(item.toteId);
    setEpc(item.epc);
    setQuantity(item.quantity);
    setMinThreshold(item.minThreshold);
    setZone(item.zone);
    setUnitPrice(item.unitPrice);
    setFormError(null);
    setModalOpen(true);
  };

  const handleToteSelect = (selectedToteId: string) => {
    setToteId(selectedToteId);
    const found = totes.find((t) => t.toteId === selectedToteId);
    if (found) {
      setEpc(found.epc);
      setZone(found.location);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    const payload = {
      sku,
      name,
      category,
      toteId,
      epc,
      quantity: Number(quantity),
      minThreshold: Number(minThreshold),
      zone,
      unitPrice: Number(unitPrice),
    };
    const res = editingItem
      ? await updateInventoryItem(editingItem.id, payload)
      : await addInventoryItem(payload);
    setSaving(false);
    if (!res.ok) {
      setFormError(res.error ?? 'Unable to save inventory item.');
      return;
    }
    setModalOpen(false);
  };

  const adjustQuantity = async (item: InventoryItem, delta: number) => {
    const nextQty = Math.max(0, item.quantity + delta);
    await updateInventoryItem(item.id, { quantity: nextQty });
  };

  const exportCsv = () => {
    const header = [
      'SKU',
      'Name',
      'Category',
      'ToteID',
      'EPC',
      'Quantity',
      'MinThreshold',
      'Zone',
      'UnitPrice',
      'Status',
      'UpdatedAt',
    ].join(',');
    const rows = filteredItems.map((i) =>
      [
        i.sku,
        `"${i.name.replace(/"/g, '""')}"`,
        i.category,
        i.toteId,
        i.epc,
        i.quantity,
        i.minThreshold,
        i.zone,
        i.unitPrice,
        i.status,
        i.updatedAt,
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wms-inventory-sqlite.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const statusBadgeClass = (status: string) => {
    switch (status) {
      case 'In Stock':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'In Transit':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Low Stock':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Out of Stock':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* SQLite Connection Banner */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              dbHealth?.ok
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-amber-50 text-amber-600'
            }`}
          >
            <Database className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <span>
                {dbHealth?.ok ? 'SQLite Database Connected' : 'Connecting to SQLite...'}
              </span>
              <span className="font-mono text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                {dbHealth?.dbPath ?? 'data/wms.db'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Engine: {dbHealth?.engine ?? 'SQLite (node:sqlite)'} · Persistent CRUD synced with Totes &amp; Low-Stock Alerts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
            />
            Sync DB
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add SKU
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {inventory.length}
            </div>
            <div className="text-xs font-medium text-slate-500">Total SKUs</div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {totalUnits}
            </div>
            <div className="text-xs font-medium text-slate-500">Total Units</div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {lowOrOutCount}
            </div>
            <div className="text-xs font-medium text-slate-500">
              Low / Out of Stock
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 font-mono font-bold text-sm">
            $
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              ${totalValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </div>
            <div className="text-xs font-medium text-slate-500">
              Inventory Value
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Inventory Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU, item name, tote, EPC..."
              className="w-full pl-9 pr-3 py-1.5 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500"
          >
            <option value="All">All Statuses</option>
            <option value="In Stock">In Stock</option>
            <option value="In Transit">In Transit</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <tr>
                <th className="py-2.5 px-4">SKU</th>
                <th className="py-2.5 px-3">Item Name</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Tote / EPC</th>
                <th className="py-2.5 px-3">Zone</th>
                <th className="py-2.5 px-3 text-center">Qty</th>
                <th className="py-2.5 px-3 text-right">Unit Price</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                    {item.sku}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-900">
                    {item.name}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                    {item.category}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="font-mono text-slate-800">{item.toteId}</div>
                    <div className="font-mono text-[11px] text-slate-400">
                      {item.epc}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                    {item.zone}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => adjustQuantity(item, -1)}
                        className="w-5 h-5 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-600"
                        title="Decrease stock"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-10 text-center font-mono font-semibold text-slate-900 tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustQuantity(item, 1)}
                        className="w-5 h-5 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-600"
                        title="Increase stock"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-700 text-right tabular-nums whitespace-nowrap">
                    ${item.unitPrice.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-semibold ${statusBadgeClass(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="p-1.5 text-slate-500 hover:text-blue-600 rounded-md hover:bg-blue-50"
                        title="Edit item"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteInventoryItem(item.id)}
                        className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50"
                        title="Delete item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredItems.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="py-12 text-center text-xs text-slate-400"
                  >
                    No inventory items found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit SKU Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-5 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-900">
                {editingItem ? `Edit ${editingItem.sku}` : 'Add Inventory SKU'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    SKU
                  </label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Item Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., UHF Gen2 Smart Labels"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Assigned Tote
                  </label>
                  <select
                    value={toteId}
                    onChange={(e) => handleToteSelect(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                  >
                    {totes.map((t) => (
                      <option key={t.toteId} value={t.toteId}>
                        {t.toteId}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    UHF EPC
                  </label>
                  <input
                    type="text"
                    value={epc}
                    onChange={(e) => setEpc(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Zone
                  </label>
                  <select
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-500"
                  >
                    {ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Min Threshold
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={minThreshold}
                    onChange={(e) => setMinThreshold(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Unit Price ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-600">{formError}</p>
              )}

              <div className="flex items-center justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {saving ? 'Saving...' : 'Save to SQLite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
