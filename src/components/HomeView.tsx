import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Leaf,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { Category, Product } from '../types/index.ts';
import { ProduceVisual } from './ProduceVisual.tsx';
import { ProductDetailModal } from './ProductDetailModal.tsx';

const TESTIMONIALS = [
  {
    quote:
      'Every morning our Vemagal harvest reaches Bengaluru kitchens within hours. Without mandi commissions, our family earns 30% more per crate.',
    name: 'Ramesh Gowda',
    role: 'Vegetable Grower',
    location: 'Kolar District',
  },
  {
    quote:
      'The spinach, Nati tomatoes, and organic ragi stay fresh all week. Knowing the exact farm and harvest date makes daily cooking healthier.',
    name: 'Ananya Rao',
    role: 'Home Buyer',
    location: 'Indiranagar, Bengaluru',
  },
  {
    quote:
      'Managing incoming orders from Accepted to Out for Delivery is straightforward even from the field. Direct payments and clear quantities save hours.',
    name: 'Kavitha Hegde',
    role: 'Organic Grower',
    location: 'Maddur, Mandya',
  },
];

export const HomeView: React.FC = () => {
  const { setActiveView, openAuth, addToCart, language, t, notify } = useApp();
  const [featured, setFeatured] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [catRes, prodRes] = await Promise.all([
          fetch('/api/categories'),
          fetch('/api/products?sort=newest'),
        ]);
        if (!active) return;
        if (catRes.ok) {
          const catData = await catRes.json();
          setCategories(catData.categories || []);
        }
        if (prodRes.ok) {
          const prodData = await prodRes.json();
          setFeatured((prodData.products || []).slice(0, 6));
        }
      } catch {
        // Non-fatal homepage fetch fallback
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleQuickAdd = async (product: Product) => {
    setBusyId(product.id);
    try {
      const qty = product.unit === 'g' ? 250 : 1;
      await addToCart(product.id, qty);
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Unable to add item.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="pb-20">
      {/* Editorial Hero Split */}
      <section className="mx-auto max-w-7xl px-4 pt-8 pb-10 sm:px-6">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8E1] bg-white p-7 sm:p-11 lg:col-span-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B6B3A]">
                {t.heroKicker}
              </p>
              <h1
                className="mt-3 text-3xl font-semibold leading-[1.12] tracking-tight text-[#132217] sm:text-4xl lg:text-[2.75rem]"
                style={{ textWrap: 'balance' }}
              >
                {t.heroTitle}
              </h1>
              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-[#526356]">
                {t.heroSubtitle}
              </p>
            </div>

            <div className="mt-8 space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveView('marketplace')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1B6B3A] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#14532D] whitespace-nowrap"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>{t.shopFreshVegetables}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('register_farmer')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#C9D6C7] bg-[#F6F9F5] px-5 py-3 text-sm font-semibold text-[#132217] transition-colors hover:bg-[#EAF1E8] whitespace-nowrap"
                >
                  <Sprout className="h-4 w-4 text-[#1B6B3A]" />
                  <span>{t.joinAsFarmer}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 border-t border-[#EFF3EE] pt-4 text-xs text-[#526356]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#132217]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1B6B3A]" />
                  Zero Middlemen Margin
                </span>
                <span aria-hidden="true">·</span>
                <span>Harvest-Day Transparency</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setActiveView('compare')}
                  className="cursor-pointer font-semibold text-[#1B6B3A] hover:underline"
                >
                  Compare Daily Mandi Rates
                </button>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[#E2E8E1] bg-[#EEF3EC] lg:col-span-6">
            <img
              src="/src/assets/images/hero_karnataka_harvest_1796129010042.jpg"
              alt="Fresh vegetables harvested directly from Karnataka farms"
              referrerPolicy="no-referrer"
              className="h-80 w-full object-cover lg:h-full"
            />
          </div>
        </div>
      </section>

      {/* Featured Vegetables Section */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B6B3A]">
              Today&apos;s Harvests
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-[#132217] sm:text-3xl">
              Featured Farm-Fresh Vegetables
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveView('marketplace')}
            className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[#1B6B3A] hover:underline whitespace-nowrap"
          >
            <span>Browse All Vegetables</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 animate-pulse rounded-xl border border-[#E2E8E1] bg-white p-4">
                <div className="h-44 rounded-lg bg-[#EFF3EE]" />
                <div className="mt-4 h-4 w-2/3 rounded bg-[#EFF3EE]" />
                <div className="mt-2 h-4 w-1/2 rounded bg-[#EFF3EE]" />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((product) => {
              const displayName =
                language === 'kn' && product.nameKn ? product.nameKn : product.name;
              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-[#E2E8E1] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div
                    onClick={() => setSelectedProductId(product.id)}
                    className="aspect-[4/3] cursor-pointer overflow-hidden"
                  >
                    <ProduceVisual
                      imageUrl={product.imageUrl}
                      name={displayName}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs text-[#526356]">
                      {language === 'kn' && product.categoryNameKn
                        ? product.categoryNameKn
                        : product.categoryName}
                      {' · '}
                      {product.district}
                    </p>
                    <div className="mt-1 flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedProductId(product.id)}
                        className="cursor-pointer text-left text-base font-semibold text-[#132217] hover:text-[#1B6B3A]"
                      >
                        {displayName}
                      </button>
                      <span className="font-mono-num text-base font-semibold text-[#1B6B3A] shrink-0">
                        ₹{product.pricePerUnit}
                        <span className="text-xs font-normal text-[#526356]">/{product.unit}</span>
                      </span>
                    </div>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#526356]">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {product.farmerName} · {product.farmLocation}
                      </span>
                    </p>
                    <p className="mt-1.5 text-xs text-[#526356]">
                      <span className="font-mono-num font-medium text-[#132217]">
                        {product.availableQty} {product.unit}
                      </span>{' '}
                      available · Harvested <span className="font-mono-num">{product.harvestDate}</span>
                    </p>

                    <div className="mt-auto flex items-center gap-2 pt-4">
                      <button
                        type="button"
                        disabled={busyId === product.id || product.availableQty <= 0}
                        onClick={() => void handleQuickAdd(product)}
                        className="flex-1 cursor-pointer rounded-lg bg-[#1B6B3A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
                      >
                        {busyId === product.id ? 'Adding...' : t.addToCart}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedProductId(product.id)}
                        className="cursor-pointer rounded-lg border border-[#D4DFD2] px-3 py-2 text-xs font-semibold text-[#132217] hover:bg-[#F6F9F5]"
                      >
                        {t.viewDetails}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Marketplace Categories Strip */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="rounded-2xl border border-[#E2E8E1] bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-[#132217]">Shop by Vegetable Category</h2>
                <p className="mt-1 text-sm text-[#526356]">
                  Explore freshly picked greens, roots, orchard fruits, and certified organic harvests.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('marketplace')}
                className="cursor-pointer text-sm font-semibold text-[#1B6B3A] hover:underline"
              >
                Open Full Catalog
              </button>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveView('marketplace')}
                  className="cursor-pointer rounded-xl border border-[#E2E8E1] bg-[#FAFBF9] p-4 text-left transition-colors hover:border-[#1B6B3A] hover:bg-[#F3F8F2]"
                >
                  <p className="text-sm font-semibold text-[#132217]">
                    {language === 'kn' && cat.nameKn ? cat.nameKn : cat.name}
                  </p>
                  <p className="mt-1 text-xs text-[#526356] line-clamp-2">{cat.description}</p>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* How It Works Section */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-[#E2E8E1] bg-white p-6 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <img
              src="/src/assets/images/farm_story_harvest_1796305697995.jpg"
              alt="Farmers sorting morning vegetable harvest directly on the farm"
              referrerPolicy="no-referrer"
              className="aspect-[4/3] w-full rounded-xl object-cover"
            />
          </div>
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B6B3A]">
              How RaithaConnect Works
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-[#132217] sm:text-3xl">
              Four simple steps from soil to doorstep
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#EFF3EE] bg-[#FAFBF9] p-4">
                <p className="font-mono-num text-xs font-semibold text-[#1B6B3A]">01</p>
                <h3 className="mt-1 text-sm font-semibold text-[#132217]">Farmers List Fresh Stock</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#526356]">
                  Growers publish available kg, harvest dates, and direct farm-gate prices in seconds.
                </p>
              </div>
              <div className="rounded-xl border border-[#EFF3EE] bg-[#FAFBF9] p-4">
                <p className="font-mono-num text-xs font-semibold text-[#1B6B3A]">02</p>
                <h3 className="mt-1 text-sm font-semibold text-[#132217]">Consumers Compare &amp; Order</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#526356]">
                  Families filter by category or district, compare rates against mandis, and add to cart.
                </p>
              </div>
              <div className="rounded-xl border border-[#EFF3EE] bg-[#FAFBF9] p-4">
                <p className="font-mono-num text-xs font-semibold text-[#1B6B3A]">03</p>
                <h3 className="mt-1 text-sm font-semibold text-[#132217]">Farmers Accept &amp; Pack</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#526356]">
                  Orders route immediately to the farmer&apos;s dashboard with automatic stock reservation.
                </p>
              </div>
              <div className="rounded-xl border border-[#EFF3EE] bg-[#FAFBF9] p-4">
                <p className="font-mono-num text-xs font-semibold text-[#1B6B3A]">04</p>
                <h3 className="mt-1 text-sm font-semibold text-[#132217]">Live Doorstep Tracking</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#526356]">
                  Follow every stage from Pending and Accepted through Processing and Delivery.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits for Farmers & Consumers */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#E2E8E1] bg-white p-7">
            <div className="flex items-center gap-2.5 text-[#1B6B3A]">
              <Sprout className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">For Farmers</span>
            </div>
            <h3 className="mt-2 text-xl font-semibold text-[#132217]">
              Higher farm-gate earnings, zero commission layers
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#526356]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B6B3A]" />
                <span>Set your own per-kg rates informed by regional mandi benchmarks.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B6B3A]" />
                <span>Manage produce listings, live stock counts, and order fulfillment from one dashboard.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B6B3A]" />
                <span>Verified farm badge builds repeat trust with urban households.</span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => openAuth('register_farmer')}
              className="mt-6 cursor-pointer rounded-lg border border-[#C9D6C7] bg-[#F6F9F5] px-4 py-2 text-sm font-semibold text-[#132217] hover:bg-[#EAF1E8]"
            >
              Register Your Farm
            </button>
          </div>

          <div className="rounded-2xl border border-[#E2E8E1] bg-white p-7">
            <div className="flex items-center gap-2.5 text-[#1B6B3A]">
              <Leaf className="h-5 w-5" />
              <span className="text-xs font-semibold uppercase tracking-wider">For Consumers</span>
            </div>
            <h3 className="mt-2 text-xl font-semibold text-[#132217]">
              Peak morning freshness with verifiable farm origin
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#526356]">
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B6B3A]" />
                <span>See the exact farmer, village, harvest date, and per-kg rate before ordering.</span>
              </li>
              <li className="flex items-start gap-2">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B6B3A]" />
                <span>Free farm delivery on baskets ₹250+ per farm with live status updates.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B6B3A]" />
                <span>Quick reordering and verified buyer ratings after every delivery.</span>
              </li>
            </ul>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveView('marketplace')}
                className="cursor-pointer rounded-lg bg-[#1B6B3A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#14532D]"
              >
                {t.shopFreshVegetables}
              </button>
              <button
                type="button"
                onClick={() => setActiveView('consumer')}
                className="cursor-pointer rounded-lg border border-[#C9D6C7] bg-[#F6F9F5] px-4 py-2 text-sm font-semibold text-[#132217] hover:bg-[#EAF1E8]"
              >
                Open Consumer Dashboard
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Customer & Farmer Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B6B3A]">
            Community Voices
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-[#132217]">
            Trusted by Karnataka Growers &amp; Households
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {TESTIMONIALS.map((item) => (
            <blockquote
              key={item.name}
              className="flex flex-col justify-between rounded-xl border border-[#E2E8E1] bg-white p-6"
            >
              <p className="text-sm leading-relaxed text-[#132217]">&ldquo;{item.quote}&rdquo;</p>
              <footer className="mt-5 border-t border-[#EFF3EE] pt-3 text-xs text-[#526356]">
                <p className="font-semibold text-[#132217]">{item.name}</p>
                <p>
                  {item.role} · {item.location}
                </p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {selectedProductId !== null && (
        <ProductDetailModal
          productId={selectedProductId}
          onClose={() => setSelectedProductId(null)}
        />
      )}
    </div>
  );
};
