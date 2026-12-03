import React from 'react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { Header } from './components/Header.tsx';
import { HomeView } from './components/HomeView.tsx';
import { MarketplaceView } from './components/MarketplaceView.tsx';
import {
  AboutUsView,
  ContactUsView,
  FarmersDirectoryView,
} from './components/FarmersAndInfoViews.tsx';
import { CompareAndMandiView } from './components/CompareAndMandiView.tsx';
import { ConsumerDashboard } from './components/ConsumerDashboard.tsx';
import { OrderTrackingView } from './components/OrderTrackingView.tsx';
import { FarmerDashboard } from './components/FarmerDashboard.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AuthView } from './components/AuthView.tsx';
import { CheckoutView } from './components/CheckoutView.tsx';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer.tsx';
import { Sprout } from 'lucide-react';

const MainShell: React.FC = () => {
  const { activeView, setActiveView, openAuth, toasts, t } = useApp();

  const navigate = (view: Parameters<typeof setActiveView>[0]) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBF9] text-[#132217]">
      <Header />

      <main className="flex-1">
        {activeView === 'home' && <HomeView />}
        {activeView === 'marketplace' && <MarketplaceView />}
        {activeView === 'farmers' && <FarmersDirectoryView />}
        {activeView === 'about' && <AboutUsView />}
        {activeView === 'contact' && <ContactUsView />}
        {activeView === 'compare' && <CompareAndMandiView />}
        {activeView === 'consumer' && <ConsumerDashboard />}
        {activeView === 'orders' && <OrderTrackingView />}
        {activeView === 'farmer' && <FarmerDashboard />}
        {activeView === 'admin' && <AdminDashboard />}
        {activeView === 'auth' && <AuthView />}
        {activeView === 'checkout' && <CheckoutView />}
      </main>

      <CartCheckoutDrawer />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
                toast.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-900'
                  : toast.type === 'success'
                    ? 'border-[#C6DEC5] bg-[#EEF5EE] text-[#132217]'
                    : 'border-[#E2E8E1] bg-white text-[#132217]'
              }`}
            >
              {toast.text}
            </div>
          ))}
        </div>
      )}

      {/* Editorial Footer */}
      <footer className="border-t border-[#E2E8E1] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 text-xs text-[#526356] sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <div className="inline-flex items-center gap-2 font-display text-base font-semibold text-[#132217]">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#1B6B3A] text-white">
                <Sprout className="h-3.5 w-3.5" />
              </span>
              <span>RaithaConnect</span>
            </div>
            <p className="mt-2 leading-relaxed">{t.tagline}</p>
            <p className="mt-2">
              Direct farmer-to-consumer fresh vegetable marketplace serving Karnataka households.
            </p>
          </div>

          <div>
            <p className="font-semibold text-[#132217]">Explore</p>
            <ul className="mt-2.5 space-y-1.5">
              <li>
                <button type="button" onClick={() => navigate('home')} className="cursor-pointer hover:text-[#1B6B3A]">
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('marketplace')} className="cursor-pointer hover:text-[#1B6B3A]">
                  Fresh Vegetables
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('farmers')} className="cursor-pointer hover:text-[#1B6B3A]">
                  Our Farmers
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('compare')} className="cursor-pointer hover:text-[#1B6B3A]">
                  Compare Mandi Rates
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-semibold text-[#132217]">Portals &amp; Support</p>
            <ul className="mt-2.5 space-y-1.5">
              <li>
                <button type="button" onClick={() => openAuth('register_farmer')} className="cursor-pointer hover:text-[#1B6B3A]">
                  Join as a Farmer
                </button>
              </li>
              <li>
                <button type="button" onClick={() => openAuth('register_consumer')} className="cursor-pointer hover:text-[#1B6B3A]">
                  Consumer Registration
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('about')} className="cursor-pointer hover:text-[#1B6B3A]">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('contact')} className="cursor-pointer hover:text-[#1B6B3A]">
                  Contact Helpdesk
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-semibold text-[#132217]">Contact &amp; Community</p>
            <p className="mt-2.5">support@raithaconnect.in</p>
            <p className="mt-1 font-mono-num">+91 80 4123 7890</p>
            <p className="mt-1">Indiranagar Stage 2, Bengaluru, Karnataka</p>
            <div className="mt-3 flex flex-wrap gap-3 font-medium text-[#132217]">
              <button type="button" onClick={() => navigate('contact')} className="cursor-pointer hover:text-[#1B6B3A]">
                Instagram
              </button>
              <button type="button" onClick={() => navigate('contact')} className="cursor-pointer hover:text-[#1B6B3A]">
                Facebook
              </button>
              <button type="button" onClick={() => navigate('contact')} className="cursor-pointer hover:text-[#1B6B3A]">
                WhatsApp Support
              </button>
            </div>
          </div>
        </div>
        <div className="border-t border-[#EFF3EE] px-4 py-4 text-center text-[11px] text-[#526356]">
          © {new Date().getFullYear()} RaithaConnect · From Farm to Home – Freshness Directly from Farmers.
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainShell />
    </AppProvider>
  );
}
