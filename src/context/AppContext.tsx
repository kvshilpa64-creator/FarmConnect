import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { Language, translations } from '../i18n/translations.ts';
import { AppUser, CartData } from '../types/index.ts';

export type AppView =
  | 'home'
  | 'marketplace'
  | 'farmers'
  | 'about'
  | 'contact'
  | 'compare'
  | 'consumer'
  | 'orders'
  | 'farmer'
  | 'admin'
  | 'auth'
  | 'checkout';

export type AuthTab =
  | 'login'
  | 'register_consumer'
  | 'register_farmer'
  | 'forgot'
  | 'admin';

interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AppContextValue {
  user: AppUser | null;
  authToken: string | null;
  authLoading: boolean;
  cart: CartData | null;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  authTab: AuthTab;
  setAuthTab: (tab: AuthTab) => void;
  openAuth: (tab?: AuthTab) => void;
  selectedFarmerFilter: number | null;
  setSelectedFarmerFilter: (farmerId: number | null) => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (typeof translations)['en'];
  apiFetch: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
  setSession: (token: string, user: AppUser) => void;
  loginWithGoogle: () => Promise<AppUser>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<AppUser | null>;
  refreshCart: () => Promise<void>;
  addToCart: (productId: number, quantity: number) => Promise<void>;
  updateCartItem: (itemId: number, quantity: number) => Promise<void>;
  removeCartItem: (itemId: number) => Promise<void>;
  toasts: ToastMessage[];
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const TOKEN_STORAGE_KEY = 'raithaconnect_session_token';
const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(() => {
    try {
      return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<CartData | null>(null);
  const [activeView, setActiveView] = useState<AppView>('home');
  const [authTab, setAuthTab] = useState<AuthTab>('login');
  const [selectedFarmerFilter, setSelectedFarmerFilter] = useState<number | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [language, setLanguage] = useState<Language>('en');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const openAuth = useCallback((tab: AuthTab = 'login') => {
    setAuthTab(tab);
    setActiveView('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const apiFetch = useCallback(
    async <T = unknown,>(url: string, options: RequestInit = {}, overrideToken?: string): Promise<T> => {
      const tokenToUse = overrideToken ?? authToken;
      const headers = new Headers(options.headers || {});
      if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
      }
      if (tokenToUse) {
        headers.set('Authorization', `Bearer ${tokenToUse}`);
      }
      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [authToken]
  );

  const refreshCartWithToken = useCallback(async (token: string | null) => {
    if (!token) {
      setCart(null);
      return;
    }
    try {
      const res = await fetch('/api/cart', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as CartData;
        setCart(data);
      }
    } catch {
      // Ignore silent cart refresh error
    }
  }, []);

  const refreshCart = useCallback(async () => {
    await refreshCartWithToken(authToken);
  }, [authToken, refreshCartWithToken]);

  const refreshMe = useCallback(async (): Promise<AppUser | null> => {
    if (!authToken) return null;
    const data = await apiFetch<{ user: AppUser }>('/api/auth/me');
    setUser(data.user);
    return data.user;
  }, [authToken, apiFetch]);

  const setSession = useCallback(
    (token: string, nextUser: AppUser) => {
      try {
        window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
      } catch {
        // Ignore storage error
      }
      setAuthToken(token);
      setUser(nextUser);
      void refreshCartWithToken(token);
    },
    [refreshCartWithToken]
  );

  useEffect(() => {
    let mounted = true;
    const restoreLocalSession = async () => {
      try {
        const saved = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
        if (saved && saved.startsWith('rc.')) {
          const res = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${saved}` },
          });
          if (res.ok && mounted) {
            const data = (await res.json()) as { user: AppUser };
            setAuthToken(saved);
            setUser(data.user);
            await refreshCartWithToken(saved);
          } else if (mounted) {
            window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
            setAuthToken(null);
          }
        }
      } catch {
        // Ignore restore failure
      }
    };

    void restoreLocalSession();

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const idToken = await fbUser.getIdToken();
          if (!mounted) return;
          setAuthToken(idToken);
          const res = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${idToken}` },
          });
          if (res.ok && mounted) {
            const data = (await res.json()) as { user: AppUser };
            setUser(data.user);
            await refreshCartWithToken(idToken);
          }
        } catch (err) {
          console.error('Firebase session sync error:', err);
        }
      }
      if (mounted) {
        setAuthLoading(false);
      }
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, [refreshCartWithToken]);

  const loginWithGoogle = useCallback(async (): Promise<AppUser> => {
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      setAuthToken(idToken);
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = (await res.json()) as { user: AppUser; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Google Sign-In failed');
      }
      setUser(data.user);
      await refreshCartWithToken(idToken);
      return data.user;
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        throw new Error(
          'Google Sign-In requires adding this preview domain to Firebase Authentication Authorized Domains, or use Email Sign-In / Registration.'
        );
      }
      if (code === 'auth/popup-closed-by-user') {
        throw new Error('Google Sign-In popup was closed before completing.');
      }
      if (code === 'auth/operation-not-allowed') {
        throw new Error('Google Sign-In provider is not enabled in Firebase Authentication.');
      }
      throw error;
    }
  }, [refreshCartWithToken]);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore if not signed in with Firebase
    }
    try {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    setAuthToken(null);
    setUser(null);
    setCart(null);
    setActiveView('home');
    notify('Signed out of RaithaConnect.', 'info');
  }, [notify]);

  const addToCart = useCallback(
    async (productId: number, quantity: number) => {
      if (!authToken) {
        openAuth('login');
        notify('Please sign in or register as a consumer to add vegetables to your cart.', 'info');
        return;
      }
      const data = await apiFetch<CartData>('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId, quantity }),
      });
      setCart(data);
      notify('Added to your cart.', 'success');
    },
    [authToken, apiFetch, notify, openAuth]
  );

  const updateCartItem = useCallback(
    async (itemId: number, quantity: number) => {
      const data = await apiFetch<CartData>(`/api/cart/items/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      });
      setCart(data);
    },
    [apiFetch]
  );

  const removeCartItem = useCallback(
    async (itemId: number) => {
      const data = await apiFetch<CartData>(`/api/cart/items/${itemId}`, {
        method: 'DELETE',
      });
      setCart(data);
    },
    [apiFetch]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        authToken,
        authLoading,
        cart,
        activeView,
        setActiveView,
        authTab,
        setAuthTab,
        openAuth,
        selectedFarmerFilter,
        setSelectedFarmerFilter,
        isCartOpen,
        setIsCartOpen,
        language,
        setLanguage,
        t: translations[language],
        apiFetch,
        setSession,
        loginWithGoogle,
        logout,
        refreshMe,
        refreshCart,
        addToCart,
        updateCartItem,
        removeCartItem,
        toasts,
        notify,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
