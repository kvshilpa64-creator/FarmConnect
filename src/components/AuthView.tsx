import React, { useEffect, useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { KeyRound, ShieldCheck, Sprout, UserCheck } from 'lucide-react';
import { auth } from '../lib/firebase.ts';
import { useApp } from '../context/AppContext.tsx';
import { KARNATAKA_DISTRICTS } from '../i18n/translations.ts';

export const AuthView: React.FC = () => {
  const {
    user,
    authTab,
    setAuthTab,
    apiFetch,
    setSession,
    loginWithGoogle,
    refreshMe,
    setActiveView,
    notify,
  } = useApp();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Forgot password form
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'verify'>('request');
  const [devResetHint, setDevResetHint] = useState('');

  // Shared registration fields
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Farmer profile fields
  const [village, setVillage] = useState('');
  const [farmerDistrict, setFarmerDistrict] = useState('Kolar');
  const [farmLocation, setFarmLocation] = useState('');
  const [bio, setBio] = useState('');

  // Consumer profile fields
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [villageOrTown, setVillageOrTown] = useState('');
  const [consumerDistrict, setConsumerDistrict] = useState('Bengaluru Urban');
  const [pinCode, setPinCode] = useState('');

  // Google user profile completion
  const [profileRole, setProfileRole] = useState<'consumer' | 'farmer'>('consumer');

  // Admin passcode status
  const [adminStatus, setAdminStatus] = useState<{ configured: boolean; mode: string } | null>(null);
  const [adminPasscode, setAdminPasscode] = useState('');
  const [adminClaimEmail, setAdminClaimEmail] = useState('');

  useEffect(() => {
    fetch('/api/auth/admin-status')
      .then((r) => r.json())
      .then((d) => setAdminStatus(d))
      .catch(() => setAdminStatus(null));
  }, []);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setMobileNumber(user.mobileNumber || '');
      if (user.farmerProfile) {
        setProfileRole('farmer');
        setVillage(user.farmerProfile.village);
        setFarmerDistrict(user.farmerProfile.district);
        setFarmLocation(user.farmerProfile.farmLocation);
        setBio(user.farmerProfile.bio);
      } else if (user.consumerProfile) {
        setProfileRole('consumer');
        setDeliveryAddress(user.consumerProfile.deliveryAddress);
        setVillageOrTown(user.consumerProfile.villageOrTown);
        setConsumerDistrict(user.consumerProfile.district);
        setPinCode(user.consumerProfile.pinCode);
      }
    }
  }, [user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setBusy(true);
    try {
      const data = await apiFetch<{ token: string; user: NonNullable<typeof user> }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      setSession(data.token, data.user);
      notify(`Welcome back, ${data.user.fullName}!`, 'success');
      if (data.user.role === 'farmer') setActiveView('farmer');
      else if (data.user.role === 'admin') setActiveView('admin');
      else setActiveView('consumer');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setDevResetHint('');
    setBusy(true);
    try {
      const data = await apiFetch<{
        ok: boolean;
        mode: 'code' | 'firebase';
        message: string;
        demoResetCode?: string;
      }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail }),
      });

      if (data.mode === 'firebase') {
        try {
          await sendPasswordResetEmail(auth, resetEmail.trim());
          setInfoMessage('Password reset email dispatched via Firebase Authentication. Check your inbox.');
        } catch {
          setInfoMessage(data.message);
        }
      } else {
        setResetStep('verify');
        setInfoMessage(data.message);
        if (data.demoResetCode) {
          setDevResetHint(data.demoResetCode);
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not initiate password reset.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setBusy(true);
    try {
      const data = await apiFetch<{ ok: boolean; message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail, code: resetCode, newPassword }),
      });
      notify(data.message, 'success');
      setLoginEmail(resetEmail);
      setLoginPassword('');
      setResetStep('request');
      setResetCode('');
      setNewPassword('');
      setDevResetHint('');
      setAuthTab('login');
      setInfoMessage('Password updated. Sign in with your new password.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent, role: 'farmer' | 'consumer') => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setBusy(true);
    try {
      const payload =
        role === 'farmer'
          ? {
              role,
              fullName,
              mobileNumber,
              email,
              password,
              village,
              district: farmerDistrict,
              farmLocation,
              bio,
            }
          : {
              role,
              fullName,
              mobileNumber,
              email,
              password,
              deliveryAddress,
              villageOrTown,
              district: consumerDistrict,
              pinCode,
            };

      const data = await apiFetch<{ token: string; user: NonNullable<typeof user> }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
      setSession(data.token, data.user);
      notify(
        role === 'farmer'
          ? 'Farmer account created! You can now list your vegetables.'
          : 'Consumer account created! Start shopping farm-fresh vegetables.',
        'success'
      );
      setActiveView(role === 'farmer' ? 'farmer' : 'consumer');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setInfoMessage('');
    setBusy(true);
    try {
      const signedUser = await loginWithGoogle();
      notify(`Signed in with Google as ${signedUser.email}`, 'success');
      if (signedUser.role === 'admin') {
        setActiveView('admin');
      } else if (signedUser.farmerProfile) {
        setActiveView('farmer');
      } else if (signedUser.consumerProfile) {
        setActiveView('consumer');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError('');
    setInfoMessage('');
    setBusy(true);
    const hasCompletedProfile = Boolean(user.farmerProfile || user.consumerProfile);
    try {
      const payload =
        (hasCompletedProfile ? user.role === 'farmer' : profileRole === 'farmer')
          ? {
              role: 'farmer',
              fullName,
              mobileNumber,
              village,
              district: farmerDistrict,
              farmLocation,
              bio,
            }
          : {
              role: 'consumer',
              fullName,
              mobileNumber,
              deliveryAddress,
              villageOrTown,
              district: consumerDistrict,
              pinCode,
            };

      if (hasCompletedProfile) {
        await apiFetch('/api/auth/profile', {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/auth/complete-profile', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      const updated = await refreshMe();
      notify('Profile updated successfully.', 'success');
      if (updated?.role === 'farmer') setActiveView('farmer');
      else if (updated?.role === 'admin') setActiveView('admin');
      else setActiveView('consumer');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const isUnclaimed = adminStatus?.mode === 'unclaimed';
      const endpoint = isUnclaimed ? '/api/auth/admin-claim' : '/api/auth/admin-login';
      const body = isUnclaimed
        ? { passcode: adminPasscode, email: adminClaimEmail }
        : { passcode: adminPasscode };
      const data = await apiFetch<{ token: string; user: NonNullable<typeof user> }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setSession(data.token, data.user);
      notify('Signed in as RaithaConnect Administrator.', 'success');
      setActiveView('admin');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Administrator authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const fillDemoAccount = (type: 'farmer' | 'consumer') => {
    setError('');
    if (type === 'farmer') {
      setLoginEmail('ramesh.kolar@demo.raithaconnect.in');
      setLoginPassword('Farmer@123');
    } else {
      setLoginEmail('ananya.bengaluru@demo.raithaconnect.in');
      setLoginPassword('Consumer@123');
    }
  };

  if (user) {
    const isOnboarding = !user.farmerProfile && !user.consumerProfile && user.role !== 'admin';
    const effectiveRole = isOnboarding ? profileRole : user.role;

    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-[#E2E8E1] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFF3EE] pb-5">
            <div>
              <p className="text-xs font-medium text-[#1B6B3A]">Signed In Account</p>
              <h1 className="mt-1 text-2xl font-semibold text-[#132217]">
                {user.fullName || user.email}
              </h1>
              <p className="mt-1 text-sm text-[#526356]">
                {user.email} · Role: <span className="font-semibold capitalize">{user.role}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setActiveView(
                  user.role === 'farmer'
                    ? 'farmer'
                    : user.role === 'admin'
                      ? 'admin'
                      : 'consumer'
                )
              }
              className="cursor-pointer rounded-lg bg-[#1B6B3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D] whitespace-nowrap"
            >
              Go to Dashboard
            </button>
          </div>

          {user.role !== 'admin' && (
            <form onSubmit={handleProfileSave} className="mt-6 space-y-4">
              <h2 className="text-base font-semibold text-[#132217]">
                {isOnboarding ? 'Complete Your RaithaConnect Profile' : 'Update Your Profile Details'}
              </h2>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                  {error}
                </div>
              )}

              {isOnboarding && (
                <div className="flex gap-2 rounded-lg bg-[#F2F6F2] p-1">
                  <button
                    type="button"
                    onClick={() => setProfileRole('consumer')}
                    className={`flex-1 cursor-pointer rounded-md py-2 text-xs font-semibold transition-colors ${
                      profileRole === 'consumer' ? 'bg-white text-[#132217] shadow-xs' : 'text-[#526356]'
                    }`}
                  >
                    Consumer Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfileRole('farmer')}
                    className={`flex-1 cursor-pointer rounded-md py-2 text-xs font-semibold transition-colors ${
                      profileRole === 'farmer' ? 'bg-white text-[#132217] shadow-xs' : 'text-[#526356]'
                    }`}
                  >
                    Farmer Profile
                  </button>
                </div>
              )}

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
                    placeholder="9845012345"
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
              </div>

              {effectiveRole === 'farmer' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#526356]">Village *</label>
                      <input
                        required
                        value={village}
                        onChange={(e) => setVillage(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#526356]">District *</label>
                      <select
                        value={farmerDistrict}
                        onChange={(e) => setFarmerDistrict(e.target.value)}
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
                      placeholder="Survey No, Hobli, Taluk"
                      className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#526356]">Farm Information / Bio</label>
                    <textarea
                      rows={2}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#526356]">Delivery Address *</label>
                    <input
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="House/Flat No, Street, Area"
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
                        value={consumerDistrict}
                        onChange={(e) => setConsumerDistrict(e.target.value)}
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
                        placeholder="560001"
                        className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full cursor-pointer rounded-lg bg-[#1B6B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
              >
                {busy ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#E2E8E1] bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-semibold text-[#132217]">
          Join or Sign In to RaithaConnect
        </h1>
        <p className="mt-1 text-sm text-[#526356]">
          Select your role to register as a Farmer or Consumer, sign in, or reset your password.
        </p>

        {/* Role / Auth Tabs */}
        <div className="mt-6 grid grid-cols-2 gap-1.5 rounded-xl bg-[#F2F6F2] p-1 sm:grid-cols-5">
          {(
            [
              ['login', 'Sign In'],
              ['register_consumer', 'Consumer Signup'],
              ['register_farmer', 'Farmer Signup'],
              ['forgot', 'Forgot Password'],
              ['admin', 'Admin Access'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setAuthTab(key);
                setError('');
                setInfoMessage('');
              }}
              className={`cursor-pointer rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                authTab === key ? 'bg-white text-[#132217] shadow-xs' : 'text-[#526356]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {infoMessage && (
          <div className="mt-5 rounded-lg border border-[#C6DEC5] bg-[#EEF5EE] px-4 py-3 text-sm text-[#132217]">
            {infoMessage}
          </div>
        )}

        {authTab === 'login' && (
          <div className="mt-6 space-y-6">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#526356]">Email Address</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="farmer@example.com"
                  className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3.5 py-2.5 text-sm focus:border-[#1B6B3A] focus:outline-none"
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-[#526356]">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(loginEmail);
                      setAuthTab('forgot');
                      setError('');
                    }}
                    className="cursor-pointer text-xs font-semibold text-[#1B6B3A] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3.5 py-2.5 text-sm focus:border-[#1B6B3A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full cursor-pointer rounded-lg bg-[#1B6B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
              >
                {busy ? 'Signing in...' : 'Sign In with Email'}
              </button>
            </form>

            {/* Working Development Test Accounts */}
            <div className="rounded-xl border border-[#E2E8E1] bg-[#FAFBF9] p-4">
              <p className="text-xs font-semibold text-[#132217]">
                Development Test Accounts (Verified with Real Password Hash)
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => fillDemoAccount('farmer')}
                  className="cursor-pointer rounded-lg border border-[#D4DFD2] bg-white px-3 py-2 text-left text-xs hover:border-[#1B6B3A]"
                >
                  <p className="font-semibold text-[#132217]">Test Farmer (Ramesh Gowda)</p>
                  <p className="mt-0.5 font-mono-num text-[11px] text-[#526356]">
                    ramesh.kolar@demo.raithaconnect.in · Farmer@123
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoAccount('consumer')}
                  className="cursor-pointer rounded-lg border border-[#D4DFD2] bg-white px-3 py-2 text-left text-xs hover:border-[#1B6B3A]"
                >
                  <p className="font-semibold text-[#132217]">Test Consumer (Ananya Rao)</p>
                  <p className="mt-0.5 font-mono-num text-[11px] text-[#526356]">
                    ananya.bengaluru@demo.raithaconnect.in · Consumer@123
                  </p>
                </button>
              </div>
            </div>

            <div className="border-t border-[#EFF3EE] pt-5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogleSignIn()}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#D4DFD2] bg-[#FAFBF9] px-5 py-2.5 text-sm font-semibold text-[#132217] hover:bg-[#EFF4EE]"
              >
                <span>Continue with Google Sign-In</span>
              </button>
            </div>
          </div>
        )}

        {authTab === 'forgot' && (
          <div className="mt-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#132217]">
              <KeyRound className="h-4 w-4 text-[#1B6B3A]" />
              <span>Reset Your Account Password</span>
            </div>

            {resetStep === 'request' ? (
              <form onSubmit={handleForgotRequest} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#526356]">
                    Registered Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3.5 py-2.5 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full cursor-pointer rounded-lg bg-[#1B6B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
                >
                  {busy ? 'Generating Reset Code...' : 'Send Verification Code'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetSubmit} className="space-y-4">
                {devResetHint && (
                  <div className="rounded-lg border border-[#D4DFD2] bg-[#FAFBF9] px-3.5 py-2.5 text-xs text-[#132217]">
                    Verification Code (expires in 15 min):{' '}
                    <span className="font-mono-num font-semibold text-[#1B6B3A]">{devResetHint}</span>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-[#526356]">Email</label>
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#526356]">
                      6-Digit Verification Code *
                    </label>
                    <input
                      required
                      pattern="\d{6}"
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      placeholder="123456"
                      className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 font-mono-num text-sm focus:border-[#1B6B3A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#526356]">
                      New Password (min 6 chars) *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex-1 cursor-pointer rounded-lg bg-[#1B6B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
                  >
                    {busy ? 'Updating...' : 'Update Password'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetStep('request')}
                    className="cursor-pointer rounded-lg border border-[#D4DFD2] px-4 py-2.5 text-xs font-semibold text-[#526356]"
                  >
                    Back
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {authTab === 'register_consumer' && (
          <form onSubmit={(e) => void handleRegister(e, 'consumer')} className="mt-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#132217]">
              <UserCheck className="h-4 w-4 text-[#1B6B3A]" />
              <span>Consumer / Customer Registration</span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#526356]">Full Name *</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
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
                  placeholder="9845012345"
                  className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526356]">Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526356]">
                  Password (min 6 chars) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
                placeholder="House No, Street, Landmark"
                className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#526356]">Village or Town *</label>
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
                  value={consumerDistrict}
                  onChange={(e) => setConsumerDistrict(e.target.value)}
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
                  placeholder="560001"
                  className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full cursor-pointer rounded-lg bg-[#1B6B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
            >
              {busy ? 'Creating Account...' : 'Create Consumer Account'}
            </button>
          </form>
        )}

        {authTab === 'register_farmer' && (
          <form onSubmit={(e) => void handleRegister(e, 'farmer')} className="mt-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#132217]">
              <Sprout className="h-4 w-4 text-[#1B6B3A]" />
              <span>Farmer Registration</span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#526356]">Full Name *</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Manjunath Gowda"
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
                  placeholder="9845054321"
                  className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526356]">Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526356]">
                  Password (min 6 chars) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526356]">Village *</label>
                <input
                  required
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="e.g. Malur"
                  className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#526356]">District *</label>
                <select
                  value={farmerDistrict}
                  onChange={(e) => setFarmerDistrict(e.target.value)}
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
                placeholder="Survey No, Road, Hobli"
                className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526356]">Profile Information / Farming Practices</label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your crops, irrigation, or natural farming practices..."
                className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full cursor-pointer rounded-lg bg-[#1B6B3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-50"
            >
              {busy ? 'Registering Farm...' : 'Register as Farmer'}
            </button>
          </form>
        )}

        {authTab === 'admin' && (
          <div className="mt-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#132217]">
              <ShieldCheck className="h-4 w-4 text-[#1B6B3A]" />
              <span>
                {adminStatus?.mode === 'unclaimed'
                  ? 'First-Run Administrator Setup'
                  : 'Administrator Sign In'}
              </span>
            </div>

            {adminStatus?.mode === 'unclaimed' ? (
              <p className="text-xs leading-relaxed text-[#526356]">
                No administrator passcode is configured yet. Set an initial administrator passcode below (minimum 8 characters) to claim the Admin Console.
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-[#526356]">
                Enter your administrator passcode or sign in via Google Sign-In with the authorized administrator account.
              </p>
            )}

            <form onSubmit={handleAdminSubmit} className="space-y-4">
              {adminStatus?.mode === 'unclaimed' && (
                <div>
                  <label className="block text-xs font-medium text-[#526356]">
                    Administrator Email (optional)
                  </label>
                  <input
                    type="email"
                    value={adminClaimEmail}
                    onChange={(e) => setAdminClaimEmail(e.target.value)}
                    placeholder="admin@raithaconnect.in"
                    className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-[#526356]">
                  {adminStatus?.mode === 'unclaimed' ? 'Create Admin Passcode *' : 'Administrator Passcode *'}
                </label>
                <input
                  type="password"
                  required
                  minLength={adminStatus?.mode === 'unclaimed' ? 8 : 1}
                  value={adminPasscode}
                  onChange={(e) => setAdminPasscode(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#D4DFD2] px-3 py-2 text-sm focus:border-[#1B6B3A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full cursor-pointer rounded-lg bg-[#132217] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3524] disabled:opacity-50"
              >
                {busy
                  ? 'Verifying...'
                  : adminStatus?.mode === 'unclaimed'
                    ? 'Claim Administrator Access'
                    : 'Sign In to Admin Console'}
              </button>
            </form>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleSignIn()}
              className="w-full cursor-pointer rounded-lg border border-[#D4DFD2] bg-[#FAFBF9] px-5 py-2.5 text-sm font-semibold text-[#132217] hover:bg-[#EFF4EE]"
            >
              Sign In with Authorized Google Account
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
