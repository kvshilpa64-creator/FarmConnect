import React, { useState } from 'react';
import { LayoutDashboard, Menu, ShoppingBag, Sprout, X } from 'lucide-react';
import { AppView, useApp } from '../context/AppContext.tsx';

export const Header: React.FC = () => {
  const {
    user,
    cart,
    activeView,
    setActiveView,
    openAuth,
    setSelectedFarmerFilter,
    setIsCartOpen,
    language,
    setLanguage,
    t,
    logout,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const cartCount = cart?.itemCount ?? 0;

  const navItems: Array<{ view: AppView; label: string }> = [
    { view: 'home', label: t.navHome },
    { view: 'marketplace', label: t.navVegetables },
    { view: 'farmers', label: t.navFarmers },
    { view: 'about', label: t.navAbout },
    { view: 'contact', label: t.navContact },
  ];

  const handleNav = (view: AppView) => {
    if (view === 'marketplace') {
      setSelectedFarmerFilter(null);
    }
    setActiveView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="sticky top-0 z-40 border-b border-[#E2E8E1] bg-white/95 backdrop-blur-sm">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single-element brand wordmark with subtle mark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="inline-flex items-center gap-2 font-display text-xl font-semibold tracking-tight text-[#132217] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B6B3A]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1B6B3A] text-white">
            <Sprout className="h-4 w-4" />
          </span>
          <span>{t.brand}</span>
        </button>

        {/* Zone 2: Single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#526356]">
          {navItems.map((item) => {
            const isActive = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view)}
                className={`whitespace-nowrap shrink-0 cursor-pointer py-1 transition-colors border-b-2 ${
                  isActive
                    ? 'border-[#1B6B3A] text-[#132217] font-semibold'
                    : 'border-transparent hover:text-[#132217] hover:border-[#C5D3C4]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {user && user.role === 'farmer' ? (
            <button
              type="button"
              onClick={() => handleNav('farmer')}
              className="whitespace-nowrap shrink-0 cursor-pointer rounded-lg bg-[#1B6B3A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#14532D]"
            >
              {t.navFarmer}
            </button>
          ) : user && user.role === 'admin' ? (
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="whitespace-nowrap shrink-0 cursor-pointer rounded-lg bg-[#1B6B3A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#14532D]"
            >
              {t.navAdmin} Dashboard
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer rounded-lg bg-[#1B6B3A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#14532D]"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>
                {t.cart} (<span className="font-mono-num">{cartCount}</span>)
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8E1] text-[#132217]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Secondary Workspace Utility Bar */}
      <div className="border-t border-[#EFF3EE] bg-[#F6F9F5]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs text-[#526356] sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-md border border-[#DCE4DB] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  language === 'en' ? 'bg-[#1B6B3A] text-white' : 'text-[#526356] hover:text-[#132217]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('kn')}
                className={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  language === 'kn' ? 'bg-[#1B6B3A] text-white' : 'text-[#526356] hover:text-[#132217]'
                }`}
              >
                ಕನ್ನಡ
              </button>
            </div>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleNav('compare')}
              className={`cursor-pointer font-medium whitespace-nowrap transition-colors ${
                activeView === 'compare' ? 'text-[#1B6B3A] font-semibold underline' : 'hover:text-[#132217]'
              }`}
            >
              {t.navCompare}
            </button>
            {(!user || user.role === 'consumer') && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => handleNav('consumer')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 font-semibold whitespace-nowrap transition-colors ${
                    activeView === 'consumer'
                      ? 'border-[#1B6B3A] bg-[#1B6B3A] text-white'
                      : 'border-[#C9D6C7] bg-white text-[#1B6B3A] hover:bg-[#EEF5EE]'
                  }`}
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span>{t.navConsumer}</span>
                </button>
              </>
            )}
            {(!user || user.role === 'farmer') && (
              <>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => handleNav('farmer')}
                  className={`hidden sm:inline-flex cursor-pointer items-center gap-1 font-medium whitespace-nowrap transition-colors ${
                    activeView === 'farmer' ? 'text-[#1B6B3A] font-semibold underline' : 'hover:text-[#132217]'
                  }`}
                >
                  <span>Farmer Dashboard</span>
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {user ? (
              <>
                <span className="truncate max-w-[180px] sm:max-w-none text-[#132217] font-medium">
                  {user.fullName || user.email}
                </span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{user.role}</span>
                <span aria-hidden="true">·</span>
                {user.role === 'consumer' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleNav('orders')}
                      className={`cursor-pointer font-medium whitespace-nowrap ${
                        activeView === 'orders' ? 'text-[#1B6B3A] font-semibold underline' : 'hover:text-[#132217]'
                      }`}
                    >
                      {t.navOrders}
                    </button>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                {user.role === 'admin' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleNav('admin')}
                      className={`cursor-pointer font-semibold whitespace-nowrap ${
                        activeView === 'admin' ? 'text-[#132217] underline' : 'text-[#1B6B3A] hover:underline'
                      }`}
                    >
                      {t.navAdmin}
                    </button>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('auth');
                    setMobileMenuOpen(false);
                  }}
                  className="cursor-pointer font-medium text-[#1B6B3A] hover:underline whitespace-nowrap"
                >
                  Profile
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="cursor-pointer font-medium text-[#526356] hover:text-[#132217] whitespace-nowrap"
                >
                  {t.signOut}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuth('login')}
                  className="cursor-pointer font-semibold text-[#132217] hover:text-[#1B6B3A] whitespace-nowrap"
                >
                  {t.login}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => openAuth('register_consumer')}
                  className="cursor-pointer font-semibold text-[#1B6B3A] hover:underline whitespace-nowrap"
                >
                  {t.register}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => openAuth('admin')}
                  className="cursor-pointer font-medium text-[#526356] hover:text-[#132217] whitespace-nowrap"
                >
                  {t.navAdmin}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#E2E8E1] bg-white px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view)}
                className={`w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                  activeView === item.view
                    ? 'bg-[#EEF5EE] text-[#1B6B3A] font-semibold'
                    : 'text-[#132217] hover:bg-[#F6F9F5]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="my-1 border-t border-[#EFF3EE] pt-1">
              {(!user || user.role === 'consumer') && (
                <button
                  type="button"
                  onClick={() => handleNav('consumer')}
                  className={`w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                    activeView === 'consumer'
                      ? 'bg-[#EEF5EE] text-[#1B6B3A] font-semibold'
                      : 'text-[#132217] hover:bg-[#F6F9F5]'
                  }`}
                >
                  {t.navConsumer}
                </button>
              )}
              {(!user || user.role === 'farmer') && (
                <button
                  type="button"
                  onClick={() => handleNav('farmer')}
                  className={`w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                    activeView === 'farmer'
                      ? 'bg-[#EEF5EE] text-[#1B6B3A] font-semibold'
                      : 'text-[#132217] hover:bg-[#F6F9F5]'
                  }`}
                >
                  Farmer Dashboard
                </button>
              )}
              {user && user.role === 'consumer' && (
                <button
                  type="button"
                  onClick={() => handleNav('orders')}
                  className={`w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                    activeView === 'orders'
                      ? 'bg-[#EEF5EE] text-[#1B6B3A] font-semibold'
                      : 'text-[#132217] hover:bg-[#F6F9F5]'
                  }`}
                >
                  {t.navOrders}
                </button>
              )}
            </div>
            {!user && (
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#EFF3EE] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    openAuth('login');
                    setMobileMenuOpen(false);
                  }}
                  className="rounded-lg border border-[#D4DFD2] px-3 py-2 text-center text-sm font-semibold text-[#132217]"
                >
                  {t.login}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openAuth('register_consumer');
                    setMobileMenuOpen(false);
                  }}
                  className="rounded-lg bg-[#1B6B3A] px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  {t.register}
                </button>
              </div>
            )}
          </nav>
        </div>
      )}
    </div>
  );
};
