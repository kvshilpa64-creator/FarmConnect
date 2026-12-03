import React, { useEffect, useState } from 'react';
import {
  ClipboardList,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  ShoppingBasket,
  Trash2,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { KARNATAKA_DISTRICTS } from '../i18n/translations.ts';
import { Category, Product } from '../types/index.ts';
import { OrderTrackingView } from './OrderTrackingView.tsx';
import { ProduceVisual } from './ProduceVisual.tsx';
import { ProductDetailModal } from './ProductDetailModal.tsx';

type ConsumerSection = 'browse' | 'cart' | 'orders' | 'profile';

export const ConsumerDashboard: React.FC = () => {
  const {
    user,
    cart,
    apiFetch,
    addToCart,
    updateCartItem,
    removeCartItem,
    setSession,
    refreshMe,
    setActiveView,
    openAuth,
    language,
    t,
    notify,
  } = useApp();

  const [section, setSection] = useState<ConsumerSection>('browse');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [villageOrTown, setVillageOrTown] = useState('');
  const [district, setDistrict] = useState('Bengaluru Urban');
  const [pinCode, setPinCode] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setMobileNumber(user.mobileNumber || '');
      if (user.consumerProfile) {
        setDeliveryAddress(user.consumerProfile.deliveryAddress);
        setVillageOrTown(user.consumerProfile.villageOrTown);
        setDistrict(user.consumerProfile.district || 'Bengaluru Urban');
        setPinCode(user.consumerProfile.pinCode);
      }
    }
  }, [user]);

  useEffect(() => {
    if (section !== 'browse') return;
    let active = true;
    async function load() {
      setLoadingProducts(true);
      try {
        const params = new URLSearchParams();
        if (searchQuery.trim()) params.set('q', searchQuery.trim());
        if (selectedCategory !== 'all') params.set('categoryId', String(selectedCategory));
        params.set('sort', sortBy);

        const [catRes, prodRes] = await Promise.all([
          fetch('/api/categories'),
          fetch(`/api/products?${params.toString()}`),
        ]);
        if (!active) return;
        if (catRes.ok) {
          const catData = await catRes.json();
          setCategories(catData.categories || []);
        }
        if (prodRes.ok) {
          const prodData = await prodRes.json();
          setProducts(prodData.products || []);
        }
      } finally {
        if (active) setLoadingProducts(false);
      }
    }
    const timer = setTimeout(() => {
      void load();
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [section, searchQuery, selectedCategory, sortBy]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          mobileNumber,
          deliveryAddress,
          villageOrTown,
          district,
          pinCode,
        }),
      });
      await refreshMe();
      notify('Consumer profile updated successfully.', 'success');
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Profile update failed.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleQuickConsumerLogin = async () => {
    try {
      const data = await apiFetch<{ token: string; user: NonNullable<typeof user> }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: 'ananya.bengaluru@demo.raithaconnect.in',
          password: 'Consumer@123',
        }),
      });
      setSession(data.token, data.user);
      notify(`Signed in as ${data.user.fullName}.`, 'success');
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Test consumer login failed.', 'error');
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold text-[#132217]">Consumer Dashboard</h1>
        <p className="mt-2 text-sm text-[#526356]">
          Sign in or register as a Consumer to browse vegetables, manage your shopping cart, track deliveries, and update your profile.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => openAuth('login')}
            className="cursor-pointer rounded-lg bg-[#1B6B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => openAuth('register_consumer')}
            className="cursor-pointer rounded-lg border border-[#D4DFD2] bg-white px-5 py-2.5 text-sm font-semibold text-[#132217] hover:bg-[#FAFBF9]"
          >
            Consumer Signup
          </button>
          <button
            type="button"
            onClick={() => void handleQuickConsumerLogin()}
            className="cursor-pointer rounded-lg border border-[#C9D6C7] bg-[#F6F9F5] px-5 py-2.5 text-sm font-semibold text-[#1B6B3A] hover:bg-[#EAF1E8]"
          >
            Try Test Consumer (Ananya Rao)
          </button>
        </div>
      </div>
    );
  }

  if (user.role === 'farmer') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold text-[#132217]">Farmer Account Active</h1>
        <p className="mt-2 text-sm text-[#526356]">
          You are currently signed in with a Farmer account. Manage your crops and incoming orders in the Farmer Dashboard.
        </p>
        <button
          type="button"
          onClick={() => setActiveView('farmer')}
          className="mt-5 cursor-pointer rounded-lg bg-[#1B6B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
        >
          Open Farmer Dashboard
        </button>
      </div>
    );
  }

  const sidebarItems: Array<{ key: ConsumerSection; label: string; icon: React.ReactNode }> = [
    { key: 'browse', label: 'Browse Vegetables', icon: <ShoppingBasket className="h-4 w-4" /> },
    {
      key: 'cart',
      label: `My Cart (${cart?.itemCount ?? 0})`,
      icon: <ShoppingBag className="h-4 w-4" />,
    },
    { key: 'orders', label: 'Orders & Tracking', icon: <ClipboardList className="h-4 w-4" /> },
    { key: 'profile', label: 'My Profile', icon: <User className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Responsive Sidebar */}
        <aside className="w-full shrink-0 lg:w-60">
          <div className="rounded-2xl border border-[#E2E8E1] bg-white p-4">
            <div className="border-b border-[#EFF3EE] pb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B6B3A]">
                Consumer Hub
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-[#132217]">
                {user.fullName}
              </p>
              <p className="truncate text-xs text-[#526356]">
                {user.consumerProfile
                  ? `${user.consumerProfile.villageOrTown}, ${user.consumerProfile.district}`
                  : user.email}
              </p>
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

        {/* Main Consumer Content */}
        <div className="min-w-0 flex-1">
          {section === 'browse' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-semibold text-[#132217]">Browse Fresh Vegetables</h1>
                  <p className="text-sm text-[#526356]">
                    Add produce directly from verified farms to your cart.
                  </p>
                </div>
                {cart && cart.itemCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setSection('cart')}
                    className="cursor-pointer rounded-lg bg-[#1B6B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
                  >
                    View Cart ({cart.itemCount}) · ₹{cart.totalPayable}
                  </button>
                )}
              </div>

              <div className="rounded-xl border border-[#E2E8E1] bg-white p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="relative sm:col-span-6">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526356]" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.searchPlaceholder}
                      className="w-full rounded-lg border border-[#D4DFD2] bg-[#FAFBF9] py-2 pl-9 pr-3 text-sm focus:border-[#1B6B3A] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <select
                      value={selectedCategory === 'all' ? 'all' : String(selectedCategory)}
                      onChange={(e) =>
                        setSelectedCategory(e.target.value === 'all' ? 'all' : Number(e.target.value))
                      }
                      className="w-full rounded-lg border border-[#D4DFD2] bg-[#FAFBF9] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                    >
                      <option value="all">{t.allCategories}</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                      className="w-full rounded-lg border border-[#D4DFD2] bg-[#FAFBF9] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                    >
                      <option value="newest">{t.sortNewest}</option>
                      <option value="price_asc">{t.sortLowHigh}</option>
                      <option value="price_desc">{t.sortHighLow}</option>
                    </select>
                  </div>
                </div>
              </div>

              {loadingProducts ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-72 animate-pulse rounded-xl border border-[#E2E8E1] bg-white" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {products.map((p) => {
                    const displayName = language === 'kn' && p.nameKn ? p.nameKn : p.name;
                    return (
                      <article
                        key={p.id}
                        className="group flex flex-col overflow-hidden rounded-xl border border-[#E2E8E1] bg-white"
                      >
                        <div
                          onClick={() => setSelectedProductId(p.id)}
                          className="aspect-[4/3] cursor-pointer overflow-hidden"
                        >
                          <ProduceVisual imageUrl={p.imageUrl} name={displayName} className="h-full w-full" />
                        </div>
                        <div className="flex flex-1 flex-col p-4">
                          <p className="text-xs text-[#526356]">
                            {p.categoryName} · {p.district}
                          </p>
                          <div className="mt-1 flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedProductId(p.id)}
                              className="cursor-pointer text-left text-sm font-semibold text-[#132217] hover:text-[#1B6B3A]"
                            >
                              {displayName}
                            </button>
                            <span className="font-mono-num text-sm font-semibold text-[#1B6B3A] shrink-0">
                              ₹{p.pricePerUnit}/{p.unit}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#526356] truncate">
                            {p.farmerName} · {p.availableQty} {p.unit} left
                          </p>
                          <div className="mt-auto flex items-center gap-2 pt-3">
                            <button
                              type="button"
                              disabled={busyId === p.id || p.availableQty <= 0}
                              onClick={async () => {
                                setBusyId(p.id);
                                try {
                                  await addToCart(p.id, p.unit === 'g' ? 250 : 1);
                                } catch (err: unknown) {
                                  notify(
                                    err instanceof Error ? err.message : 'Unable to add item.',
                                    'error'
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="flex-1 cursor-pointer rounded-lg bg-[#1B6B3A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
                            >
                              {busyId === p.id ? 'Adding...' : t.addToCart}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedProductId(p.id)}
                              className="cursor-pointer rounded-lg border border-[#D4DFD2] px-3 py-2 text-xs font-semibold text-[#132217]"
                            >
                              Details
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {section === 'cart' && (
            <div className="rounded-2xl border border-[#E2E8E1] bg-white p-6">
              <h1 className="text-xl font-semibold text-[#132217]">My Shopping Cart</h1>
              {!cart || cart.items.length === 0 ? (
                <div className="py-12 text-center">
                  <ShoppingBag className="mx-auto h-9 w-9 text-[#9FB29E]" />
                  <p className="mt-3 text-base font-semibold text-[#132217]">{t.emptyCart}</p>
                  <p className="mt-1 text-sm text-[#526356]">{t.emptyCartDesc}</p>
                  <button
                    type="button"
                    onClick={() => setSection('browse')}
                    className="mt-5 cursor-pointer rounded-lg bg-[#1B6B3A] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Browse Vegetables
                  </button>
                </div>
              ) : (
                <div className="mt-5 space-y-5">
                  {cart.farmerGroups.map((group) => (
                    <div key={group.farmerId} className="rounded-xl border border-[#E2E8E1] bg-[#FAFBF9] p-4">
                      <div className="flex items-center justify-between border-b border-[#E2E8E1] pb-2 text-xs">
                        <span className="font-semibold text-[#132217]">
                          {group.farmerName} · {group.district}
                        </span>
                        <span className="font-mono-num text-[#526356]">
                          {group.deliveryFee === 0 ? 'Free delivery' : `Delivery ₹${group.deliveryFee}`}
                        </span>
                      </div>
                      <div className="mt-3 divide-y divide-[#EFF3EE]">
                        {group.items.map((item) => {
                          const step = item.unit === 'g' ? 250 : 1;
                          return (
                            <div
                              key={item.itemId}
                              className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                            >
                              <div>
                                <p className="text-sm font-semibold text-[#132217]">{item.name}</p>
                                <p className="font-mono-num text-xs text-[#526356]">
                                  ₹{item.pricePerUnit}/{item.unit}
                                </p>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void updateCartItem(
                                        item.itemId,
                                        Math.round((item.quantity - step) * 100) / 100
                                      )
                                    }
                                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#D4DFD2] bg-white"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <span className="min-w-[52px] text-center font-mono-num text-xs font-semibold">
                                    {item.quantity} {item.unit}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void updateCartItem(
                                        item.itemId,
                                        Math.round((item.quantity + step) * 100) / 100
                                      )
                                    }
                                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-[#D4DFD2] bg-white"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <span className="min-w-[70px] text-right font-mono-num text-sm font-semibold">
                                  ₹{item.lineTotal}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => void removeCartItem(item.itemId)}
                                  className="cursor-pointer text-[#758679] hover:text-red-700"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EFF3EE] pt-4">
                    <div className="space-y-0.5 text-sm">
                      <p className="text-[#526356]">
                        Subtotal: <span className="font-mono-num font-semibold text-[#132217]">₹{cart.subtotal}</span>
                        {' · '}Delivery:{' '}
                        <span className="font-mono-num font-semibold text-[#132217]">
                          {cart.deliveryFee === 0 ? 'FREE' : `₹${cart.deliveryFee}`}
                        </span>
                      </p>
                      <p className="text-base font-semibold text-[#132217]">
                        Total Payable: <span className="font-mono-num text-[#1B6B3A]">₹{cart.totalPayable}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveView('checkout')}
                      className="cursor-pointer rounded-lg bg-[#1B6B3A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
                    >
                      {t.checkout}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {section === 'orders' && <OrderTrackingView embedded />}

          {section === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="space-y-4 rounded-2xl border border-[#E2E8E1] bg-white p-6"
            >
              <h1 className="text-xl font-semibold text-[#132217]">Consumer Profile &amp; Address</h1>
              <p className="text-xs text-[#526356]">
                Keep your delivery details up to date for faster checkout.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#526356]">Full Name *</label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526356]">
                    Mobile Number (10 digits) *
                  </label>
                  <input
                    required
                    pattern="\d{10}"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#526356]">Delivery Address *</label>
                <input
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-[#526356]">Village / Town *</label>
                  <input
                    required
                    value={villageOrTown}
                    onChange={(e) => setVillageOrTown(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526356]">District *</label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  >
                    {KARNATAKA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526356]">PIN Code *</label>
                  <input
                    required
                    pattern="\d{6}"
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="cursor-pointer rounded-lg bg-[#1B6B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
              >
                {savingProfile ? 'Saving...' : 'Update Profile'}
              </button>
            </form>
          )}
        </div>
      </div>

      {selectedProductId !== null && (
        <ProductDetailModal
          productId={selectedProductId}
          onClose={() => setSelectedProductId(null)}
        />
      )}
    </div>
  );
};
