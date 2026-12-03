import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ClipboardList,
  Edit3,
  LayoutDashboard,
  Package,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { KARNATAKA_DISTRICTS } from '../i18n/translations.ts';
import {
  Category,
  CropInsight,
  NotificationItem,
  Order,
  Product,
} from '../types/index.ts';

interface FarmerDashboardData {
  stats: {
    totalProducts: number;
    availableStock: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalSales: number;
  };
  products: Product[];
  lowStockProducts: Product[];
  orders: Order[];
  notifications: NotificationItem[];
}

type FarmerSection =
  | 'overview'
  | 'products'
  | 'add'
  | 'incoming_orders'
  | 'completed_orders'
  | 'profile'
  | 'insights';

const PRESET_IMAGES = [
  { label: 'Tomatoes', url: '/src/assets/images/veg_tomatoes_crate_1796129011861.jpg' },
  { label: 'Red Onions', url: '/src/assets/images/single_red_onions_1796307040772.jpg' },
  { label: 'Potatoes', url: '/src/assets/images/single_potatoes_1796307040605.jpg' },
  { label: 'Carrots', url: '/src/assets/images/single_carrots_1796307041266.jpg' },
  { label: 'French Beans', url: '/src/assets/images/single_french_beans_1796307042619.jpg' },
  { label: 'Palak (Spinach)', url: '/src/assets/images/single_spinach_1796307042080.jpg' },
  { label: 'Green Chillies', url: '/src/assets/images/single_green_chillies_1796307044280.jpg' },
  { label: 'Coriander Illustration', url: 'svg:coriander' },
  { label: "Ladies' Finger Illustration", url: 'svg:bhindi' },
  { label: 'Cabbage Illustration', url: 'svg:cabbage' },
  { label: 'Cauliflower Illustration', url: 'svg:cauliflower' },
  { label: 'Brinjal Illustration', url: 'svg:brinjal' },
  { label: 'Cucumber Illustration', url: 'svg:cucumber' },
  { label: 'Pomegranate Illustration', url: 'svg:pomegranate' },
  { label: 'Yelakki Banana Illustration', url: 'svg:banana' },
  { label: 'Ragi Illustration', url: 'svg:ragi' },
  { label: 'Sweet Maize Illustration', url: 'svg:maize' },
  { label: 'Coconut Illustration', url: 'svg:coconut' },
];

const QUICK_CROP_PRESETS = [
  {
    name: 'Tomatoes',
    nameKn: 'ಟೊಮೆಟೊ',
    slug: 'seasonal-vegetables',
    unit: 'kg',
    imageUrl: '/src/assets/images/veg_tomatoes_crate_1796129011861.jpg',
  },
  {
    name: 'Palak (Spinach)',
    nameKn: 'ಪಾಲಕ್ ಸೊಪ್ಪು',
    slug: 'leafy-vegetables',
    unit: 'bunch',
    imageUrl: '/src/assets/images/single_spinach_1796307042080.jpg',
  },
  {
    name: 'Red Onions',
    nameKn: 'ಕೆಂಪು ಈರುಳ್ಳಿ',
    slug: 'root-vegetables',
    unit: 'kg',
    imageUrl: '/src/assets/images/single_red_onions_1796307040772.jpg',
  },
  {
    name: 'Potatoes',
    nameKn: 'ಆಲೂಗಡ್ಡೆ',
    slug: 'root-vegetables',
    unit: 'kg',
    imageUrl: '/src/assets/images/single_potatoes_1796307040605.jpg',
  },
  {
    name: 'Carrots',
    nameKn: 'ಕ್ಯಾರೆಟ್',
    slug: 'root-vegetables',
    unit: 'kg',
    imageUrl: '/src/assets/images/single_carrots_1796307041266.jpg',
  },
  {
    name: 'French Beans',
    nameKn: 'ಹುರುಳಿಕಾಯಿ',
    slug: 'seasonal-vegetables',
    unit: 'kg',
    imageUrl: '/src/assets/images/single_french_beans_1796307042619.jpg',
  },
  {
    name: 'Green Chillies',
    nameKn: 'ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ',
    slug: 'other-vegetables',
    unit: 'kg',
    imageUrl: '/src/assets/images/single_green_chillies_1796307044280.jpg',
  },
  {
    name: 'Fresh Pomegranates',
    nameKn: 'ದಾಳಿಂಬೆ',
    slug: 'fresh-fruits',
    unit: 'kg',
    imageUrl: 'svg:pomegranate',
  },
];

const NEXT_STAGE_MAP: Record<string, { label: string; next: string }> = {
  Accepted: {
    label: 'Start Processing',
    next: 'Processing',
  },
  Processing: {
    label: 'Mark Out for Delivery',
    next: 'Out for Delivery',
  },
  'Out for Delivery': {
    label: 'Mark Delivered',
    next: 'Delivered',
  },
};

export const FarmerDashboard: React.FC = () => {
  const { user, apiFetch, openAuth, refreshMe, language, t, notify } = useApp();
  const [data, setData] = useState<FarmerDashboardData | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<FarmerSection>('overview');

  // Product Form State (used both by Add section & Edit modal)
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [name, setName] = useState('');
  const [nameKn, setNameKn] = useState('');
  const [categoryId, setCategoryId] = useState<number>(1);
  const [unit, setUnit] = useState('kg');
  const [pricePerUnit, setPricePerUnit] = useState('');
  const [availableQty, setAvailableQty] = useState('');
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [farmLocation, setFarmLocation] = useState('');
  const [district, setDistrict] = useState('Kolar');
  const [imageUrl, setImageUrl] = useState(PRESET_IMAGES[0]!.url);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isSeasonal, setIsSeasonal] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Order Decline Dialog
  const [rejectOrderId, setRejectOrderId] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Profile Edit State
  const [profileName, setProfileName] = useState('');
  const [profileMobile, setProfileMobile] = useState('');
  const [profileVillage, setProfileVillage] = useState('');
  const [profileDistrict, setProfileDistrict] = useState('Kolar');
  const [profileLocation, setProfileLocation] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Gemini AI Crop Insights
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiInsights, setAiInsights] = useState<CropInsight | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!user || (user.role !== 'farmer' && user.role !== 'admin')) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [dash, catRes] = await Promise.all([
        apiFetch<FarmerDashboardData>('/api/farmer/dashboard'),
        fetch('/api/categories').then((r) => r.json()),
      ]);
      setData(dash);
      const cats: Category[] = catRes.categories || [];
      setCategories(cats);
      if (cats[0]) {
        setCategoryId((prev) => prev || cats[0]!.id);
      }
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Failed to load farmer hub.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, apiFetch, notify]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (user) {
      setProfileName(user.fullName || '');
      setProfileMobile(user.mobileNumber || '');
      if (user.farmerProfile) {
        setFarmLocation((prev) => prev || user.farmerProfile!.farmLocation);
        setDistrict(user.farmerProfile.district || 'Kolar');
        setProfileVillage(user.farmerProfile.village);
        setProfileDistrict(user.farmerProfile.district || 'Kolar');
        setProfileLocation(user.farmerProfile.farmLocation);
        setProfileBio(user.farmerProfile.bio || '');
      }
    }
  }, [user]);

  const resetProductForm = () => {
    setEditingProduct(null);
    setName('');
    setNameKn('');
    setCategoryId(categories[0]?.id ?? 1);
    setUnit('kg');
    setPricePerUnit('');
    setAvailableQty('');
    setHarvestDate(new Date().toISOString().slice(0, 10));
    setDescription('');
    setFarmLocation(user?.farmerProfile?.farmLocation || '');
    setDistrict(user?.farmerProfile?.district || 'Kolar');
    setImageUrl(PRESET_IMAGES[0]!.url);
    setIsAvailable(true);
    setIsSeasonal(false);
  };

  const openAddSection = () => {
    resetProductForm();
    setEditModalOpen(false);
    setSection('add');
  };

  const openEditForm = (p: Product) => {
    setEditingProduct(p);
    setName(p.name);
    setNameKn(p.nameKn || '');
    setCategoryId(p.categoryId);
    setUnit(p.unit);
    setPricePerUnit(String(p.pricePerUnit));
    setAvailableQty(String(p.availableQty));
    setHarvestDate(p.harvestDate);
    setDescription(p.description || '');
    setFarmLocation(p.farmLocation);
    setDistrict(p.district);
    setImageUrl(p.imageUrl || PRESET_IMAGES[0]!.url);
    setIsAvailable(p.isAvailable);
    setIsSeasonal(p.isSeasonal);
    setEditModalOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Please upload a valid PNG, JPEG, or WebP image file.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 800;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          setImageUrl(dataUrl);
          notify('Vegetable image prepared.', 'success');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const payload = {
        name,
        nameKn,
        categoryId,
        unit,
        pricePerUnit: Number(pricePerUnit),
        availableQty: Number(availableQty),
        harvestDate,
        description,
        farmLocation,
        district,
        imageUrl,
        isAvailable,
        isSeasonal,
      };
      if (editingProduct) {
        await apiFetch(`/api/farmer/products/${editingProduct.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Vegetable listing updated.', 'success');
        setEditModalOpen(false);
      } else {
        await apiFetch('/api/farmer/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Vegetable listed on RaithaConnect marketplace!', 'success');
        resetProductForm();
        setSection('products');
      }
      await loadDashboard();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Failed to save vegetable.', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    try {
      await apiFetch(`/api/farmer/products/${id}`, { method: 'DELETE' });
      notify('Vegetable listing deleted.', 'info');
      await loadDashboard();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleToggleAvailability = async (p: Product) => {
    try {
      await apiFetch(`/api/farmer/products/${p.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isAvailable: !p.isAvailable }),
      });
      await loadDashboard();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleQuickStockAdjust = async (p: Product, delta: number) => {
    const nextQty = Math.max(0, Math.round((p.availableQty + delta) * 100) / 100);
    try {
      await apiFetch(`/api/farmer/products/${p.id}`, {
        method: 'PUT',
        body: JSON.stringify({ availableQty: nextQty, isAvailable: nextQty > 0 }),
      });
      notify(`Updated ${p.name} stock to ${nextQty} ${p.unit}.`, 'success');
      await loadDashboard();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Stock update failed.', 'error');
    }
  };

  const applyQuickPreset = (preset: (typeof QUICK_CROP_PRESETS)[number]) => {
    setName(preset.name);
    setNameKn(preset.nameKn);
    setUnit(preset.unit);
    setImageUrl(preset.imageUrl);
    const matchedCat = categories.find((c) => c.slug === preset.slug);
    if (matchedCat) setCategoryId(matchedCat.id);
  };

  const handleOrderStatus = async (orderId: number, status: string, reason?: string) => {
    try {
      await apiFetch(`/api/farmer/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, rejectionReason: reason }),
      });
      notify(`Order updated to "${status}".`, 'success');
      setRejectOrderId(null);
      setRejectionReason('');
      await loadDashboard();
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Order update failed.', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: profileName,
          mobileNumber: profileMobile,
          village: profileVillage,
          district: profileDistrict,
          farmLocation: profileLocation,
          bio: profileBio,
        }),
      });
      await refreshMe();
      notify('Farmer profile updated successfully.', 'success');
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Profile update failed.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleGenerateInsights = async () => {
    setAiLoading(true);
    setAiError('');
    try {
      const res = await apiFetch<{ insights: CropInsight }>('/api/ai/crop-insights', {
        method: 'POST',
        body: JSON.stringify({ language }),
      });
      setAiInsights(res.insights);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Could not fetch AI selling suggestions.');
    } finally {
      setAiLoading(false);
    }
  };

  if (!user || (user.role !== 'farmer' && user.role !== 'admin')) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold text-[#132217]">{t.farmerDashboardTitle}</h1>
        <p className="mt-2 text-sm text-[#526356]">
          Register or sign in with a Farmer account to list vegetables, upload harvest photos, manage stock, and fulfill consumer orders.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => openAuth('login')}
            className="cursor-pointer rounded-lg bg-[#1B6B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => openAuth('register_farmer')}
            className="cursor-pointer rounded-lg border border-[#D4DFD2] bg-white px-5 py-2.5 text-sm font-semibold text-[#132217]"
          >
            Farmer Registration
          </button>
        </div>
      </div>
    );
  }

  const incomingOrders = (data?.orders ?? []).filter(
    (o) => !['Delivered', 'Cancelled'].includes(o.status)
  );
  const completedOrdersList = (data?.orders ?? []).filter((o) =>
    ['Delivered', 'Cancelled'].includes(o.status)
  );

  const sidebarItems: Array<{ key: FarmerSection; label: string; icon: React.ReactNode }> = [
    { key: 'overview', label: 'Sales Summary', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      key: 'products',
      label: `My Vegetables (${data?.products.length ?? 0})`,
      icon: <Package className="h-4 w-4" />,
    },
    { key: 'add', label: 'Add Vegetable', icon: <Plus className="h-4 w-4" /> },
    {
      key: 'incoming_orders',
      label: `Incoming Orders (${incomingOrders.length})`,
      icon: <ClipboardList className="h-4 w-4" />,
    },
    {
      key: 'completed_orders',
      label: `Completed Orders (${completedOrdersList.length})`,
      icon: <CheckCircle2 className="h-4 w-4" />,
    },
    { key: 'profile', label: 'Farm Profile', icon: <User className="h-4 w-4" /> },
    { key: 'insights', label: 'AI Crop Insights', icon: <Sparkles className="h-4 w-4" /> },
  ];

  const renderProductFormFields = () => (
    <form onSubmit={handleSaveProduct} className="space-y-4">
      {!editingProduct && (
        <div className="rounded-xl border border-[#E2E8E1] bg-[#FAFBF9] p-3">
          <p className="text-xs font-medium text-[#526356]">{t.quickFillCrop}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_CROP_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => applyQuickPreset(preset)}
                className="cursor-pointer rounded-md border border-[#D4DFD2] bg-white px-2.5 py-1.5 text-xs font-medium text-[#132217] hover:border-[#1B6B3A] hover:bg-[#EEF5EE]"
              >
                {language === 'kn' ? preset.nameKn : preset.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-[#526356]">Vegetable Name *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Tomatoes"
            className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#526356]">
            Kannada Name (optional)
          </label>
          <input
            value={nameKn}
            onChange={(e) => setNameKn(e.target.value)}
            placeholder="e.g. ಟೊಮೆಟೊ"
            className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#526356]">Category *</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#526356]">Unit *</label>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
          >
            <option value="kg">kg</option>
            <option value="g">g (grams)</option>
            <option value="piece">piece</option>
            <option value="bunch">bunch</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#526356]">
            Price per {unit} (₹) *
          </label>
          <input
            type="number"
            required
            min="1"
            step="0.5"
            value={pricePerUnit}
            onChange={(e) => setPricePerUnit(e.target.value)}
            placeholder="30"
            className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#526356]">
            Available Quantity ({unit}) *
          </label>
          <input
            type="number"
            required
            min="0"
            step="0.5"
            value={availableQty}
            onChange={(e) => setAvailableQty(e.target.value)}
            placeholder="100"
            className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#526356]">Harvest Date *</label>
          <input
            type="date"
            required
            value={harvestDate}
            onChange={(e) => setHarvestDate(e.target.value)}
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
      </div>

      <div>
        <label className="block text-xs font-medium text-[#526356]">Farm Location *</label>
        <input
          required
          value={farmLocation}
          onChange={(e) => setFarmLocation(e.target.value)}
          className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-[#526356]">Description</label>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Freshness, variety, and growing notes..."
          className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
        />
      </div>

      <div className="rounded-xl border border-[#E2E8E1] bg-[#FAFBF9] p-3.5">
        <label className="block text-xs font-semibold text-[#132217]">Vegetable Image</label>
        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] text-[#526356]">Choose Produce Photo</label>
            <select
              value={PRESET_IMAGES.some((p) => p.url === imageUrl) ? imageUrl : 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') setImageUrl(e.target.value);
              }}
              className="mt-1 w-full rounded-lg border border-[#D4DFD2] bg-white px-2.5 py-2 text-xs"
            >
              {PRESET_IMAGES.map((img) => (
                <option key={img.url} value={img.url}>
                  {img.label}
                </option>
              ))}
              {!PRESET_IMAGES.some((p) => p.url === imageUrl) && (
                <option value="custom">Uploaded Custom Photo</option>
              )}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-[#526356]">Or Upload From Device</label>
            <label className="mt-1 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#B7C9B5] bg-white px-3 py-2 text-xs font-medium text-[#1B6B3A] hover:bg-[#EFF4EE]">
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Photo</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={isAvailable}
            onChange={(e) => setIsAvailable(e.target.checked)}
            className="accent-[#1B6B3A]"
          />
          <span>Available for ordering</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={isSeasonal}
            onChange={(e) => setIsSeasonal(e.target.checked)}
            className="accent-[#1B6B3A]"
          />
          <span>Highlight as Seasonal Pick</span>
        </label>
      </div>

      <div className="flex justify-end gap-3 border-t border-[#EFF3EE] pt-4">
        {editingProduct && (
          <button
            type="button"
            onClick={() => setEditModalOpen(false)}
            className="cursor-pointer rounded-lg border border-[#D4DFD2] px-4 py-2 text-sm font-medium text-[#526356]"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={savingProduct}
          className="cursor-pointer rounded-lg bg-[#1B6B3A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
        >
          {savingProduct ? 'Saving...' : editingProduct ? 'Update Vegetable' : 'Publish Vegetable'}
        </button>
      </div>
    </form>
  );

  const renderOrderCard = (order: Order) => {
    const nextStep = NEXT_STAGE_MAP[order.status];
    return (
      <div key={order.id} className="rounded-xl border border-[#E2E8E1] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFF3EE] pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono-num text-sm font-semibold text-[#132217]">
                {order.orderCode}
              </span>
              <span className="text-xs font-semibold text-[#1B6B3A]">· {order.status}</span>
            </div>
            <p className="mt-1 text-xs text-[#526356]">
              Customer: <span className="font-semibold text-[#132217]">{order.customerName}</span> ·{' '}
              {order.mobileNumber}
            </p>
            <p className="text-xs text-[#526356]">
              Deliver to: {order.deliveryAddress}, {order.villageOrTown}, {order.district} -{' '}
              {order.pinCode} ({order.preferredDeliveryDate}, {order.deliveryTimeSlot})
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono-num text-lg font-semibold text-[#1B6B3A]">
              ₹{order.totalAmount}
            </p>
            <p className="text-xs text-[#526356]">{order.paymentMethod}</p>
          </div>
        </div>

        <div className="mt-3 space-y-1 text-sm">
          {order.items.map((it, idx) => (
            <div key={idx} className="flex justify-between text-[#132217]">
              <span>
                {it.productName} — {it.quantity} {it.unit} × ₹{it.unitPrice}
              </span>
              <span className="font-mono-num font-medium">₹{it.lineTotal}</span>
            </div>
          ))}
        </div>

        {order.rejectionReason && (
          <p className="mt-2 text-xs text-red-700">Reason: {order.rejectionReason}</p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {order.status === 'Pending' && (
            <>
              <button
                type="button"
                onClick={() => void handleOrderStatus(order.id, 'Accepted')}
                className="cursor-pointer rounded-lg bg-[#1B6B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
              >
                Accept Order
              </button>
              <button
                type="button"
                onClick={() => setRejectOrderId(order.id)}
                className="cursor-pointer rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
              >
                Reject Order
              </button>
            </>
          )}

          {nextStep && (
            <button
              type="button"
              onClick={() => void handleOrderStatus(order.id, nextStep.next)}
              className="cursor-pointer rounded-lg bg-[#1B6B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
            >
              {nextStep.label}
            </button>
          )}
        </div>

        {rejectOrderId === order.id && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
            <input
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter reason for declining order..."
              className="flex-1 rounded border border-red-200 bg-white px-3 py-1.5 text-xs focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleOrderStatus(order.id, 'Cancelled', rejectionReason)}
              className="cursor-pointer rounded bg-red-700 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Confirm Decline
            </button>
            <button
              type="button"
              onClick={() => setRejectOrderId(null)}
              className="cursor-pointer text-xs text-[#526356]"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Responsive Sidebar */}
        <aside className="w-full shrink-0 lg:w-64">
          <div className="rounded-2xl border border-[#E2E8E1] bg-white p-4">
            <div className="border-b border-[#EFF3EE] pb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B6B3A]">
                Farmer Dashboard
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-[#132217]">
                {user.fullName}
              </p>
              <p className="truncate text-xs text-[#526356]">
                {user.farmerProfile
                  ? `${user.farmerProfile.village}, ${user.farmerProfile.district}`
                  : user.email}
              </p>
            </div>

            <nav className="mt-3 flex flex-row gap-1 overflow-x-auto lg:flex-col">
              {sidebarItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    if (item.key === 'add') resetProductForm();
                    setSection(item.key);
                  }}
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

        {/* Main Workspace */}
        <div className="min-w-0 flex-1 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-[#132217]">
                {t.farmerDashboardTitle}
              </h1>
              <p className="text-sm text-[#526356]">
                Manage your vegetable listings, incoming orders, stock, and earnings.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddSection}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1B6B3A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>{t.addNewProduce}</span>
            </button>
          </div>

          {loading ? (
            <div className="h-64 animate-pulse rounded-xl border border-[#E2E8E1] bg-white" />
          ) : section === 'overview' ? (
            <div className="space-y-6">
              {data && data.stats.pendingOrders > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#C6DEC5] bg-[#EEF5EE] px-5 py-3.5">
                  <p className="text-sm font-semibold text-[#132217]">
                    <span className="font-mono-num">{data.stats.pendingOrders}</span> · {t.pendingActionTitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSection('incoming_orders')}
                    className="cursor-pointer rounded-lg bg-[#1B6B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
                  >
                    {t.reviewOrdersBtn}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-[#E2E8E1] bg-white p-4">
                  <p className="text-xs text-[#526356]">{t.listedProducts}</p>
                  <p className="mt-1 font-mono-num text-2xl font-semibold text-[#132217]">
                    {data?.stats.totalProducts ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8E1] bg-white p-4">
                  <p className="text-xs text-[#526356]">{t.availableStock}</p>
                  <p className="mt-1 font-mono-num text-2xl font-semibold text-[#132217]">
                    {data?.stats.availableStock ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8E1] bg-white p-4">
                  <p className="text-xs text-[#526356]">{t.totalOrders}</p>
                  <p className="mt-1 font-mono-num text-2xl font-semibold text-[#132217]">
                    {data?.stats.totalOrders ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8E1] bg-white p-4">
                  <p className="text-xs text-[#526356]">{t.pendingOrders}</p>
                  <p className="mt-1 font-mono-num text-2xl font-semibold text-amber-700">
                    {data?.stats.pendingOrders ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8E1] bg-white p-4">
                  <p className="text-xs text-[#526356]">{t.completedOrders}</p>
                  <p className="mt-1 font-mono-num text-2xl font-semibold text-[#1B6B3A]">
                    {data?.stats.completedOrders ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8E1] bg-white p-4">
                  <p className="text-xs text-[#526356]">{t.totalSales}</p>
                  <p className="mt-1 font-mono-num text-2xl font-semibold text-[#1B6B3A]">
                    ₹{data?.stats.totalSales ?? 0}
                  </p>
                </div>
              </div>

              {data && (data.lowStockProducts.length > 0 || data.notifications.length > 0) && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {data.lowStockProducts.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-amber-950">
                        <AlertTriangle className="h-4 w-4 text-amber-700" />
                        <span>Low-Stock Alerts ({data.lowStockProducts.length})</span>
                      </div>
                      <ul className="mt-2 space-y-1 text-xs text-amber-900">
                        {data.lowStockProducts.map((p) => (
                          <li key={p.id}>
                            {p.name}: <span className="font-mono-num font-semibold">{p.availableQty} {p.unit}</span> remaining
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {data.notifications.length > 0 && (
                    <div className="rounded-xl border border-[#E2E8E1] bg-white p-4">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#132217]">
                          <Bell className="h-4 w-4 text-[#1B6B3A]" />
                          Recent Alerts
                        </span>
                        <button
                          type="button"
                          onClick={() => void apiFetch('/api/notifications/read', { method: 'POST' }).then(() => loadDashboard())}
                          className="cursor-pointer text-xs font-medium text-[#1B6B3A] hover:underline"
                        >
                          Mark read
                        </button>
                      </div>
                      <ul className="mt-2 space-y-1.5 text-xs text-[#526356]">
                        {data.notifications.slice(0, 4).map((n) => (
                          <li key={n.id} className={!n.isRead ? 'font-semibold text-[#132217]' : ''}>
                            {n.title} — {n.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : section === 'products' ? (
            <div className="overflow-x-auto rounded-xl border border-[#E2E8E1] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8E1] bg-[#FAFBF9] text-xs text-[#526356]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Vegetable</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 text-right font-medium">Price</th>
                    <th className="px-4 py-3 text-right font-medium">Stock</th>
                    <th className="px-4 py-3 font-medium">Harvest Date</th>
                    <th className="px-4 py-3 font-medium">Availability</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF3EE]">
                  {!data || data.products.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-[#526356]">
                        No vegetables listed yet. Click &ldquo;Add New Vegetable&rdquo; to publish your harvest.
                      </td>
                    </tr>
                  ) : (
                    data.products.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAFBF9]">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#132217]">{p.name}</p>
                          <p className="text-xs text-[#526356]">{p.farmLocation}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#526356]">{p.categoryName}</td>
                        <td className="px-4 py-3 text-right font-mono-num font-semibold text-[#1B6B3A]">
                          ₹{p.pricePerUnit}/{p.unit}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleQuickStockAdjust(p, -5)}
                              className="cursor-pointer rounded border border-[#D4DFD2] bg-white px-2 py-1 font-mono-num text-xs hover:bg-[#EFF4EE]"
                            >
                              -5
                            </button>
                            <span className="min-w-[60px] text-center font-mono-num text-xs font-semibold">
                              {p.availableQty} {p.unit}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleQuickStockAdjust(p, 5)}
                              className="cursor-pointer rounded border border-[#D4DFD2] bg-white px-2 py-1 font-mono-num text-xs hover:bg-[#EFF4EE]"
                            >
                              +5
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono-num text-xs text-[#526356]">{p.harvestDate}</td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => void handleToggleAvailability(p)}
                            className={`cursor-pointer rounded px-2.5 py-1 text-xs font-semibold ${
                              p.isAvailable
                                ? 'bg-[#EEF5EE] text-[#1B6B3A]'
                                : 'bg-[#F3F4F6] text-[#526356]'
                            }`}
                          >
                            {p.isAvailable ? 'Available' : 'Paused'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditForm(p)}
                              aria-label={`Edit ${p.name}`}
                              className="cursor-pointer rounded p-1.5 text-[#526356] hover:bg-[#EFF4EE] hover:text-[#132217]"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteProduct(p.id)}
                              aria-label={`Delete ${p.name}`}
                              className="cursor-pointer rounded p-1.5 text-[#526356] hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : section === 'add' ? (
            <div className="rounded-2xl border border-[#E2E8E1] bg-white p-6">
              <h2 className="mb-4 text-lg font-semibold text-[#132217]">Add New Vegetable Listing</h2>
              {renderProductFormFields()}
            </div>
          ) : section === 'incoming_orders' ? (
            <div className="space-y-4">
              {incomingOrders.length === 0 ? (
                <div className="rounded-xl border border-[#E2E8E1] bg-white p-12 text-center text-sm text-[#526356]">
                  No pending or in-progress orders right now.
                </div>
              ) : (
                incomingOrders.map(renderOrderCard)
              )}
            </div>
          ) : section === 'completed_orders' ? (
            <div className="space-y-4">
              {completedOrdersList.length === 0 ? (
                <div className="rounded-xl border border-[#E2E8E1] bg-white p-12 text-center text-sm text-[#526356]">
                  No delivered or cancelled orders archived yet.
                </div>
              ) : (
                completedOrdersList.map(renderOrderCard)
              )}
            </div>
          ) : section === 'profile' ? (
            <form
              onSubmit={handleSaveProfile}
              className="space-y-4 rounded-2xl border border-[#E2E8E1] bg-white p-6"
            >
              <h2 className="text-lg font-semibold text-[#132217]">Farmer Profile &amp; Farm Details</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#526356]">Full Name *</label>
                  <input
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526356]">Mobile Number *</label>
                  <input
                    required
                    pattern="\d{10}"
                    value={profileMobile}
                    onChange={(e) => setProfileMobile(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526356]">Village *</label>
                  <input
                    required
                    value={profileVillage}
                    onChange={(e) => setProfileVillage(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#526356]">District *</label>
                  <select
                    value={profileDistrict}
                    onChange={(e) => setProfileDistrict(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  >
                    {KARNATAKA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526356]">Farm Location *</label>
                <input
                  required
                  value={profileLocation}
                  onChange={(e) => setProfileLocation(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526356]">Farm Practices / Bio</label>
                <textarea
                  rows={3}
                  value={profileBio}
                  onChange={(e) => setProfileBio(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="cursor-pointer rounded-lg bg-[#1B6B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
              >
                {savingProfile ? 'Saving...' : 'Save Farm Profile'}
              </button>
            </form>
          ) : (
            <div className="rounded-2xl border border-[#E2E8E1] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#132217]">
                    AI Crop Selling &amp; Pricing Suggestions
                  </h2>
                  <p className="text-xs text-[#526356]">
                    Analyzes your current farm inventory, district, and order activity to suggest seasonal opportunities and pricing actions.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void handleGenerateInsights()}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1B6B3A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{aiLoading ? 'Analyzing...' : 'Generate Selling Insights'}</span>
                </button>
              </div>

              {aiError && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {aiError}
                </div>
              )}

              {aiInsights && (
                <div className="mt-6 space-y-4 border-t border-[#EFF3EE] pt-5">
                  <div>
                    <p className="text-xs font-semibold text-[#1B6B3A]">Recommendation Summary</p>
                    <h3 className="mt-1 text-lg font-semibold text-[#132217]">
                      {aiInsights.headline}
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-[#E2E8E1] bg-[#FAFBF9] p-4">
                      <p className="text-xs font-semibold text-[#132217]">Pricing &amp; Stock Action</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#526356]">
                        {aiInsights.pricingSuggestion}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E2E8E1] bg-[#FAFBF9] p-4">
                      <p className="text-xs font-semibold text-[#132217]">Direct-to-Home Bundle Tip</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#526356]">
                        {aiInsights.bundlingTip}
                      </p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#E2E8E1] bg-[#FAFBF9] p-4">
                    <p className="text-xs font-semibold text-[#132217]">
                      Seasonal Crop Opportunities for Your District
                    </p>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#526356]">
                      {aiInsights.seasonalOpportunities.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Edit Product Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E2E8E1] bg-white p-6 shadow-xl">
            <h2 className="mb-4 text-xl font-semibold text-[#132217]">Edit Vegetable Listing</h2>
            {renderProductFormFields()}
          </div>
        </div>
      )}
    </div>
  );
};
