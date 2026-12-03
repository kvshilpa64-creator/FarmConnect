import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  FolderTree,
  Mail,
  Package,
  Plus,
  ShieldAlert,
  Sprout,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { Category, ContactMessageItem } from '../types/index.ts';

interface AdminOverview {
  stats: {
    totalFarmers: number;
    totalConsumers: number;
    totalUsers: number;
    totalProducts: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    grossSales: number;
  };
  farmers: Array<{
    userId: number;
    fullName: string;
    email: string;
    mobileNumber: string;
    isActive: boolean;
    village: string;
    district: string;
    farmLocation: string;
    verified: boolean;
    isDemo: boolean;
  }>;
  consumers: Array<{
    userId: number;
    fullName: string;
    email: string;
    mobileNumber: string;
    isActive: boolean;
    villageOrTown: string;
    district: string;
    pinCode: string;
    isDemo: boolean;
  }>;
  products: Array<{
    id: number;
    name: string;
    unit: string;
    pricePerUnit: number;
    availableQty: number;
    district: string;
    isAvailable: boolean;
    isDemo: boolean;
    farmerName: string;
    categoryName: string;
  }>;
  orders: Array<{
    id: number;
    orderCode: string;
    status: string;
    customerName: string;
    farmerName?: string;
    district: string;
    totalAmount: number;
    paymentMethod: string;
    createdAt: string;
  }>;
  categories: Category[];
  contactMessages: ContactMessageItem[];
}

type AdminSection =
  | 'overview'
  | 'farmers'
  | 'consumers'
  | 'products'
  | 'orders'
  | 'categories'
  | 'messages';

export const AdminDashboard: React.FC = () => {
  const { user, apiFetch, openAuth, t, notify } = useApp();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<AdminSection>('overview');

  const [catName, setCatName] = useState('');
  const [catNameKn, setCatNameKn] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const loadOverview = useCallback(async () => {
    if (!user || user.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<AdminOverview>('/api/admin/overview');
      setData(res);
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Failed to load admin overview.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, apiFetch, notify]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const toggleFarmerVerify = async (userId: number, current: boolean) => {
    try {
      await apiFetch(`/api/admin/farmers/${userId}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ verified: !current }),
      });
      notify(!current ? 'Farmer verified.' : 'Verification removed.', 'info');
      await loadOverview();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  const toggleUserActive = async (userId: number, current: boolean) => {
    try {
      await apiFetch(`/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !current }),
      });
      notify(!current ? 'Account activated.' : 'Account suspended.', 'info');
      await loadOverview();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  };

  const removeProduct = async (id: number) => {
    try {
      await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      notify('Product listing removed.', 'info');
      await loadOverview();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Failed to remove listing.', 'error');
    }
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name: catName, nameKn: catNameKn, description: catDesc }),
      });
      setCatName('');
      setCatNameKn('');
      setCatDesc('');
      notify('Category added.', 'success');
      await loadOverview();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Could not add category.', 'error');
    }
  };

  const deleteCategory = async (id: number) => {
    try {
      await apiFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
      notify('Category deleted.', 'info');
      await loadOverview();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Cannot delete category.', 'error');
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-[#526356]" />
        <h1 className="mt-3 text-2xl font-semibold text-[#132217]">{t.adminDashboardTitle}</h1>
        <p className="mt-2 text-sm text-[#526356]">
          Administrator authentication is required to monitor platform accounts, listings, orders, and marketplace activity.
        </p>
        <button
          type="button"
          onClick={() => openAuth('admin')}
          className="mt-5 cursor-pointer rounded-lg bg-[#132217] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3524]"
        >
          Administrator Sign In
        </button>
      </div>
    );
  }

  const sidebarItems: Array<{ key: AdminSection; label: string; icon: React.ReactNode }> = [
    { key: 'overview', label: 'Marketplace Activity', icon: <Activity className="h-4 w-4" /> },
    {
      key: 'farmers',
      label: `Farmers (${data?.stats.totalFarmers ?? 0})`,
      icon: <Sprout className="h-4 w-4" />,
    },
    {
      key: 'consumers',
      label: `Consumers (${data?.stats.totalConsumers ?? 0})`,
      icon: <Users className="h-4 w-4" />,
    },
    {
      key: 'products',
      label: `Products (${data?.stats.totalProducts ?? 0})`,
      icon: <Package className="h-4 w-4" />,
    },
    {
      key: 'orders',
      label: `All Orders (${data?.stats.totalOrders ?? 0})`,
      icon: <ClipboardList className="h-4 w-4" />,
    },
    { key: 'categories', label: 'Categories', icon: <FolderTree className="h-4 w-4" /> },
    {
      key: 'messages',
      label: `Inquiries (${data?.contactMessages.length ?? 0})`,
      icon: <Mail className="h-4 w-4" />,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-8 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-64">
          <div className="rounded-2xl border border-[#E2E8E1] bg-white p-4">
            <div className="border-b border-[#EFF3EE] pb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B6B3A]">
                Admin Console
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-[#132217]">
                {user.fullName}
              </p>
              <p className="truncate text-xs text-[#526356]">{user.email}</p>
            </div>
            <nav className="mt-3 flex flex-row gap-1 overflow-x-auto lg:flex-col">
              {sidebarItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSection(item.key)}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium whitespace-nowrap transition-colors ${
                    section === item.key
                      ? 'bg-[#EEF5EE] font-semibold text-[#1B6B3A]'
                      : 'text-[#526356] hover:bg-[#FAFBF9] hover:text-[#132217]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </aside>

        <div className="min-w-0 flex-1 space-y-6">
          <div>
            <h1 className="text-2xl font-semibold text-[#132217]">{t.adminDashboardTitle}</h1>
            <p className="mt-1 text-sm text-[#526356]">
              Platform KPIs, user governance, product moderation, and live order monitoring.
            </p>
          </div>

          {/* Platform KPIs */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-[#E2E8E1] bg-white p-4">
              <p className="text-xs text-[#526356]">Farmers</p>
              <p className="mt-1 font-mono-num text-2xl font-semibold">{data?.stats.totalFarmers ?? 0}</p>
            </div>
            <div className="rounded-xl border border-[#E2E8E1] bg-white p-4">
              <p className="text-xs text-[#526356]">Consumers</p>
              <p className="mt-1 font-mono-num text-2xl font-semibold">{data?.stats.totalConsumers ?? 0}</p>
            </div>
            <div className="rounded-xl border border-[#E2E8E1] bg-white p-4">
              <p className="text-xs text-[#526356]">Products</p>
              <p className="mt-1 font-mono-num text-2xl font-semibold">{data?.stats.totalProducts ?? 0}</p>
            </div>
            <div className="rounded-xl border border-[#E2E8E1] bg-white p-4">
              <p className="text-xs text-[#526356]">Total Orders</p>
              <p className="mt-1 font-mono-num text-2xl font-semibold">{data?.stats.totalOrders ?? 0}</p>
            </div>
            <div className="rounded-xl border border-[#E2E8E1] bg-white p-4">
              <p className="text-xs text-[#526356]">Pending</p>
              <p className="mt-1 font-mono-num text-2xl font-semibold text-amber-700">
                {data?.stats.pendingOrders ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8E1] bg-white p-4">
              <p className="text-xs text-[#526356]">Gross Sales</p>
              <p className="mt-1 font-mono-num text-2xl font-semibold text-[#1B6B3A]">
                ₹{data?.stats.grossSales ?? 0}
              </p>
            </div>
          </div>

          {loading || !data ? (
            <div className="h-64 animate-pulse rounded-xl border border-[#E2E8E1] bg-white" />
          ) : section === 'overview' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-[#E2E8E1] bg-white p-5">
                <h2 className="text-base font-semibold text-[#132217]">Recent Marketplace Orders</h2>
                {data.orders.length === 0 ? (
                  <p className="mt-4 text-sm text-[#526356]">No orders recorded yet.</p>
                ) : (
                  <div className="mt-3 divide-y divide-[#EFF3EE]">
                    {data.orders.slice(0, 6).map((o) => (
                      <div key={o.id} className="flex items-center justify-between py-2.5 text-xs">
                        <div>
                          <p className="font-mono-num font-semibold text-[#132217]">
                            {o.orderCode} · {o.status}
                          </p>
                          <p className="text-[#526356]">
                            {o.customerName} &larr; {o.farmerName || 'Farmer'}
                          </p>
                        </div>
                        <span className="font-mono-num font-semibold text-[#1B6B3A]">
                          ₹{o.totalAmount}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[#E2E8E1] bg-white p-5">
                <h2 className="text-base font-semibold text-[#132217]">Latest Vegetable Listings</h2>
                <div className="mt-3 divide-y divide-[#EFF3EE]">
                  {data.products.slice(0, 6).map((p) => (
                    <div key={p.id} className="flex items-center justify-between py-2.5 text-xs">
                      <div>
                        <p className="font-semibold text-[#132217]">{p.name}</p>
                        <p className="text-[#526356]">
                          {p.farmerName} · {p.district} · {p.categoryName}
                        </p>
                      </div>
                      <span className="font-mono-num font-semibold text-[#1B6B3A]">
                        ₹{p.pricePerUnit}/{p.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : section === 'farmers' ? (
            <div className="overflow-x-auto rounded-xl border border-[#E2E8E1] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8E1] bg-[#FAFBF9] text-xs text-[#526356]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Farmer</th>
                    <th className="px-4 py-3 font-medium">Location</th>
                    <th className="px-4 py-3 font-medium">Mobile</th>
                    <th className="px-4 py-3 font-medium">Verification</th>
                    <th className="px-4 py-3 font-medium">Account</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF3EE]">
                  {data.farmers.map((f) => (
                    <tr key={f.userId}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#132217]">{f.fullName}</p>
                        <p className="text-xs text-[#526356]">{f.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#526356]">
                        {f.village}, {f.district}
                      </td>
                      <td className="px-4 py-3 font-mono-num text-xs">{f.mobileNumber}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => void toggleFarmerVerify(f.userId, f.verified)}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold ${
                            f.verified
                              ? 'bg-[#EEF5EE] text-[#1B6B3A]'
                              : 'bg-[#F3F4F6] text-[#526356]'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{f.verified ? 'Verified' : 'Verify Farm'}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => void toggleUserActive(f.userId, f.isActive)}
                          className={`cursor-pointer rounded px-2.5 py-1 text-xs font-semibold ${
                            f.isActive
                              ? 'bg-[#EEF5EE] text-[#1B6B3A]'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {f.isActive ? 'Active' : 'Suspended'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : section === 'consumers' ? (
            <div className="overflow-x-auto rounded-xl border border-[#E2E8E1] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8E1] bg-[#FAFBF9] text-xs text-[#526356]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Consumer</th>
                    <th className="px-4 py-3 font-medium">Town / District</th>
                    <th className="px-4 py-3 font-medium">Mobile</th>
                    <th className="px-4 py-3 font-medium">Account Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF3EE]">
                  {data.consumers.map((c) => (
                    <tr key={c.userId}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#132217]">{c.fullName}</p>
                        <p className="text-xs text-[#526356]">{c.email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#526356]">
                        {c.villageOrTown}, {c.district} - {c.pinCode}
                      </td>
                      <td className="px-4 py-3 font-mono-num text-xs">{c.mobileNumber}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => void toggleUserActive(c.userId, c.isActive)}
                          className={`cursor-pointer rounded px-2.5 py-1 text-xs font-semibold ${
                            c.isActive ? 'bg-[#EEF5EE] text-[#1B6B3A]' : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {c.isActive ? 'Active' : 'Suspended'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : section === 'products' ? (
            <div className="overflow-x-auto rounded-xl border border-[#E2E8E1] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8E1] bg-[#FAFBF9] text-xs text-[#526356]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Product</th>
                    <th className="px-4 py-3 font-medium">Farmer</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 text-right font-medium">Price</th>
                    <th className="px-4 py-3 text-right font-medium">Stock</th>
                    <th className="px-4 py-3 text-right font-medium">Moderate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF3EE]">
                  {data.products.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-semibold text-[#132217]">{p.name}</td>
                      <td className="px-4 py-3 text-xs text-[#526356]">
                        {p.farmerName} ({p.district})
                      </td>
                      <td className="px-4 py-3 text-xs text-[#526356]">{p.categoryName}</td>
                      <td className="px-4 py-3 text-right font-mono-num">
                        ₹{p.pricePerUnit}/{p.unit}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num">
                        {p.availableQty} {p.unit}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void removeProduct(p.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : section === 'orders' ? (
            <div className="overflow-x-auto rounded-xl border border-[#E2E8E1] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8E1] bg-[#FAFBF9] text-xs text-[#526356]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Order Code</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Farmer</th>
                    <th className="px-4 py-3 font-medium">District</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF3EE]">
                  {data.orders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-[#526356]">
                        No orders recorded yet.
                      </td>
                    </tr>
                  ) : (
                    data.orders.map((o) => (
                      <tr key={o.id}>
                        <td className="px-4 py-3 font-mono-num font-semibold text-[#132217]">
                          {o.orderCode}
                        </td>
                        <td className="px-4 py-3 text-sm">{o.customerName}</td>
                        <td className="px-4 py-3 text-xs text-[#526356]">{o.farmerName || '-'}</td>
                        <td className="px-4 py-3 text-xs text-[#526356]">{o.district}</td>
                        <td className="px-4 py-3 text-xs font-semibold text-[#1B6B3A]">{o.status}</td>
                        <td className="px-4 py-3 text-right font-mono-num font-semibold">
                          ₹{o.totalAmount}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : section === 'categories' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form
                onSubmit={addCategory}
                className="space-y-4 rounded-xl border border-[#E2E8E1] bg-white p-5 lg:col-span-5"
              >
                <h2 className="text-base font-semibold text-[#132217]">Add Vegetable Category</h2>
                <div>
                  <label className="block text-xs font-medium text-[#526356]">Category Name *</label>
                  <input
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="e.g. Organic Pulses"
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526356]">Kannada Name</label>
                  <input
                    value={catNameKn}
                    onChange={(e) => setCatNameKn(e.target.value)}
                    placeholder="e.g. ಸಾವಯವ ಬೇಳೆಕಾಳುಗಳು"
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526356]">Description</label>
                  <input
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1B6B3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Category</span>
                </button>
              </form>

              <div className="overflow-x-auto rounded-xl border border-[#E2E8E1] bg-white lg:col-span-7">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E2E8E1] bg-[#FAFBF9] text-xs text-[#526356]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Category</th>
                      <th className="px-4 py-3 font-medium">Kannada</th>
                      <th className="px-4 py-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF3EE]">
                    {data.categories.map((cat) => (
                      <tr key={cat.id}>
                        <td className="px-4 py-3 font-semibold text-[#132217]">{cat.name}</td>
                        <td className="px-4 py-3 text-xs text-[#526356]">{cat.nameKn || '-'}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => void deleteCategory(cat.id)}
                            className="cursor-pointer text-xs font-semibold text-red-700 hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {data.contactMessages.length === 0 ? (
                <div className="rounded-xl border border-[#E2E8E1] bg-white p-10 text-center text-sm text-[#526356]">
                  No contact inquiries submitted yet.
                </div>
              ) : (
                data.contactMessages.map((msg) => (
                  <div key={msg.id} className="rounded-xl border border-[#E2E8E1] bg-white p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#132217]">{msg.subject}</h3>
                      <span className="font-mono-num text-xs text-[#526356]">
                        {new Date(msg.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#526356]">
                      From: <strong className="text-[#132217]">{msg.name}</strong> ({msg.email}
                      {msg.phone ? ` · ${msg.phone}` : ''})
                    </p>
                    <p className="mt-2.5 text-sm text-[#132217]">{msg.message}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
