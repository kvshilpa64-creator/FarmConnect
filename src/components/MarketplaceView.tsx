import React, { useEffect, useState } from 'react';
import {
  ArrowUpDown,
  MapPin,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { KARNATAKA_DISTRICTS } from '../i18n/translations.ts';
import { Category, Product } from '../types/index.ts';
import { ProduceVisual } from './ProduceVisual.tsx';
import { ProductDetailModal } from './ProductDetailModal.tsx';

export const MarketplaceView: React.FC = () => {
  const {
    addToCart,
    language,
    t,
    notify,
    selectedFarmerFilter,
    setSelectedFarmerFilter,
  } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [seasonalOnly, setSeasonalOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');

  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [busyProductId, setBusyProductId] = useState<number | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (searchQuery.trim()) params.set('q', searchQuery.trim());
        if (selectedCategory !== 'all') params.set('categoryId', String(selectedCategory));
        if (selectedFarmerFilter) params.set('farmerId', String(selectedFarmerFilter));
        if (selectedDistrict !== 'all') params.set('district', selectedDistrict);
        if (seasonalOnly) params.set('seasonal', 'true');
        params.set('sort', sortBy);

        const [catRes, prodRes] = await Promise.all([
          fetch('/api/categories'),
          fetch(`/api/products?${params.toString()}`),
        ]);

        if (!catRes.ok || !prodRes.ok) {
          throw new Error('Unable to load vegetable marketplace listings.');
        }

        const catJson = await catRes.json();
        const prodJson = await prodRes.json();

        if (!active) return;
        setCategories(catJson.categories || []);
        setProducts(prodJson.products || []);
      } catch (err: unknown) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load marketplace.');
      } finally {
        if (active) setLoading(false);
      }
    }
    const timer = setTimeout(() => {
      void load();
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, selectedCategory, selectedFarmerFilter, selectedDistrict, seasonalOnly, sortBy]);

  const getQty = (product: Product) => {
    const step = product.unit === 'g' ? 250 : 1;
    return quantities[product.id] ?? step;
  };

  const adjustQty = (product: Product, delta: number) => {
    const step = product.unit === 'g' ? 250 : 1;
    const current = getQty(product);
    const next = Math.round((current + delta * step) * 100) / 100;
    if (next < step) return;
    if (next > product.availableQty) {
      notify(`Maximum ${product.availableQty} ${product.unit} available from this farmer.`, 'info');
      return;
    }
    setQuantities((prev) => ({ ...prev, [product.id]: next }));
  };

  const handleAdd = async (product: Product) => {
    const qty = getQty(product);
    if (qty > product.availableQty) {
      notify(`Only ${product.availableQty} ${product.unit} available.`, 'error');
      return;
    }
    setBusyProductId(product.id);
    try {
      await addToCart(product.id, qty);
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Could not add to cart.', 'error');
    } finally {
      setBusyProductId(null);
    }
  };

  const filteredFarmerName =
    selectedFarmerFilter && products.length > 0 ? products[0].farmerName : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 pb-16 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B6B3A]">
            {t.tagline}
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#132217]">
            {language === 'kn' ? 'ತರಕಾರಿ ಮಾರುಕಟ್ಟೆ' : 'Vegetable Marketplace'}
          </h1>
        </div>
        <span className="text-xs text-[#526356]">
          <span className="font-mono-num font-semibold text-[#132217]">{products.length}</span>{' '}
          fresh listings available
        </span>
      </div>

      {/* Active Farmer Filter Notice */}
      {selectedFarmerFilter && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#C9D6C7] bg-[#F2F7F1] px-4 py-2.5 text-sm text-[#132217]">
          <span>
            Showing produce from{' '}
            <strong>{filteredFarmerName || `Farmer #${selectedFarmerFilter}`}</strong>
          </span>
          <button
            type="button"
            onClick={() => setSelectedFarmerFilter(null)}
            className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#1B6B3A] hover:underline"
          >
            <X className="h-3.5 w-3.5" />
            Show All Farmers
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="mt-5 rounded-xl border border-[#E2E8E1] bg-white p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526356]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-lg border border-[#D4DFD2] bg-[#FAFBF9] py-2.5 pl-10 pr-4 text-sm text-[#132217] placeholder:text-[#758679] focus:border-[#1B6B3A] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="relative md:col-span-3">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526356]" />
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="w-full rounded-lg border border-[#D4DFD2] bg-[#FAFBF9] py-2.5 pl-9 pr-3 text-sm text-[#132217] focus:border-[#1B6B3A] focus:bg-white focus:outline-none"
            >
              <option value="all">{t.allDistricts}</option>
              {KARNATAKA_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="relative md:col-span-2">
            <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526356]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full rounded-lg border border-[#D4DFD2] bg-[#FAFBF9] py-2.5 pl-9 pr-3 text-sm text-[#132217] focus:border-[#1B6B3A] focus:bg-white focus:outline-none"
            >
              <option value="newest">{t.sortNewest}</option>
              <option value="price_asc">{t.sortLowHigh}</option>
              <option value="price_desc">{t.sortHighLow}</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => setSeasonalOnly((v) => !v)}
              className={`flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                seasonalOnly
                  ? 'border-[#1B6B3A] bg-[#1B6B3A] text-white'
                  : 'border-[#D4DFD2] bg-[#FAFBF9] text-[#132217] hover:bg-[#EFF4EE]'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span>{t.seasonalOnly}</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#132217] text-white'
                : 'bg-[#F2F6F2] text-[#526356] hover:text-[#132217]'
            }`}
          >
            {t.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-[#132217] text-white'
                  : 'bg-[#F2F6F2] text-[#526356] hover:text-[#132217]'
              }`}
            >
              {language === 'kn' && cat.nameKn ? cat.nameKn : cat.name}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-96 animate-pulse rounded-xl border border-[#E2E8E1] bg-white p-4"
            >
              <div className="h-48 rounded-lg bg-[#EFF3EE]" />
              <div className="mt-4 h-4 w-2/3 rounded bg-[#EFF3EE]" />
              <div className="mt-2 h-4 w-1/2 rounded bg-[#EFF3EE]" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-6 rounded-xl border border-[#E2E8E1] bg-white px-6 py-12 text-center">
          <p className="text-base font-semibold text-[#132217]">{t.noProduceMatch}</p>
          <p className="mt-1 text-sm text-[#526356]">{t.noProduceDesc}</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setSelectedDistrict('all');
              setSelectedFarmerFilter(null);
              setSeasonalOnly(false);
            }}
            className="mt-4 cursor-pointer rounded-lg bg-[#1B6B3A] px-4 py-2 text-sm font-medium text-white hover:bg-[#14532D]"
          >
            {t.resetFilters}
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const qty = getQty(product);
            const computedPrice = Math.round(qty * product.pricePerUnit * 100) / 100;
            const displayName =
              language === 'kn' && product.nameKn ? product.nameKn : product.name;

            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#E2E8E1] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div
                  onClick={() => setSelectedProductId(product.id)}
                  className="relative aspect-[4/3] cursor-pointer overflow-hidden"
                >
                  <ProduceVisual
                    imageUrl={product.imageUrl}
                    name={displayName}
                    className="h-full w-full"
                  />
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#526356]">
                    <span className="truncate">
                      {language === 'kn' && product.categoryNameKn
                        ? product.categoryNameKn
                        : product.categoryName}
                      {' · '}
                      {product.district}
                    </span>
                    {product.avgRating ? (
                      <span className="inline-flex items-center gap-1 font-mono-num text-[#132217] shrink-0">
                        <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                        {product.avgRating}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-1.5 flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedProductId(product.id)}
                      className="cursor-pointer text-left text-base font-semibold text-[#132217] hover:text-[#1B6B3A]"
                    >
                      {displayName}
                    </button>
                    <div className="text-right shrink-0">
                      <span className="font-mono-num text-base font-semibold text-[#1B6B3A]">
                        ₹{product.pricePerUnit}
                      </span>
                      <span className="text-xs text-[#526356]">/{product.unit}</span>
                    </div>
                  </div>

                  <p className="mt-1 text-xs text-[#526356] truncate">
                    {product.farmerName} · {product.farmLocation}
                  </p>

                  <p className="mt-1.5 text-xs text-[#526356]">
                    {t.harvestedOn} <span className="font-mono-num">{product.harvestDate}</span>
                    {' · '}
                    <span
                      className={
                        product.availableQty <= 10
                          ? 'font-semibold text-amber-700'
                          : 'text-[#132217]'
                      }
                    >
                      <span className="font-mono-num">{product.availableQty}</span> {product.unit}{' '}
                      {t.available}
                    </span>
                  </p>

                  <div className="mt-auto pt-4">
                    <div className="flex items-center justify-between rounded-lg border border-[#E2E8E1] bg-[#FAFBF9] px-2.5 py-1.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => adjustQty(product, -1)}
                          aria-label="Decrease quantity"
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#D4DFD2] bg-white text-[#132217] hover:bg-[#EFF4EE]"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="min-w-[54px] text-center font-mono-num text-xs font-semibold text-[#132217]">
                          {qty} {product.unit}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustQty(product, 1)}
                          aria-label="Increase quantity"
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#D4DFD2] bg-white text-[#132217] hover:bg-[#EFF4EE]"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="text-right">
                        <span className="text-[11px] text-[#526356]">Total </span>
                        <span className="font-mono-num text-sm font-semibold text-[#132217]">
                          ₹{computedPrice}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyProductId === product.id || product.availableQty <= 0}
                        onClick={() => void handleAdd(product)}
                        className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#1B6B3A] px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#14532D] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ShoppingBag className="h-4 w-4" />
                        <span>
                          {busyProductId === product.id
                            ? 'Adding...'
                            : product.availableQty <= 0
                              ? t.outOfStock
                              : t.addToCart}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedProductId(product.id)}
                        className="cursor-pointer rounded-lg border border-[#D4DFD2] bg-white px-3 py-2.5 text-xs font-semibold text-[#132217] hover:bg-[#F2F6F2] whitespace-nowrap"
                      >
                        {t.viewDetails}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedProductId !== null && (
        <ProductDetailModal
          productId={selectedProductId}
          onClose={() => setSelectedProductId(null)}
        />
      )}
    </div>
  );
};
