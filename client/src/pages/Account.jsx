import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, LayoutDashboard, LogOut, Package, ShieldCheck, ShoppingBag, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/products';
import { apiFetch } from '../lib/api';
import GoogleSignInButton from '../components/GoogleSignInButton';

const readLastOrder = () => {
  try {
    const raw = localStorage.getItem('baali-last-order');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export default function Account() {
  const {
    user,
    token,
    isAuthenticated,
    register,
    verifyOtp,
    resendOtp,
    login,
    loginWithGoogle,
    logout,
  } = useAuth();
  const { totalItems, openCart } = useCart();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    termsAccepted: true,
  });
  const [pendingOtpEmail, setPendingOtpEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);

  const rawFallbackOrder = readLastOrder();
  const fallbackOrder =
    rawFallbackOrder &&
    user &&
    ((rawFallbackOrder.userId && String(rawFallbackOrder.userId) === String(user._id)) ||
      (rawFallbackOrder.user &&
        String(rawFallbackOrder.user._id || rawFallbackOrder.user) === String(user._id)))
      ? rawFallbackOrder
      : null;

  useEffect(() => {
    setAvatarBroken(false);
  }, [user?.avatar?.url]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setOrders([]);
      return;
    }
    let cancelled = false;
    setOrdersLoading(true);
    apiFetch('/api/orders?limit=20', { token })
      .then((res) => {
        if (!cancelled && Array.isArray(res?.data)) {
          setOrders(res.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setOrdersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, token]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setError('');
    setInfo('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setInfo('');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (mode === 'forgot') {
      setSubmitting(true);
      try {
        const res = await apiFetch('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email: form.email.trim().toLowerCase() }),
        });
        setInfo(res.message || 'If an account exists, a reset email has been sent.');
      } catch (err) {
        setError(err.message || 'Could not send reset email.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'register') {
      if (!form.name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (!form.password || form.password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
      if (!form.termsAccepted) {
        setError('You must accept the Terms & Conditions to register.');
        return;
      }
    } else if (!form.password || form.password.length < 6) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'forgot') {
      setSubmitting(true);
      try {
        const res = await apiFetch('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email: form.email.trim().toLowerCase() }),
        });
        setInfo(res.message || 'If an account exists, a reset email has been sent.');
      } catch (err) {
        setError(err.message || 'Could not send reset email.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'register') {
        const result = await register(form);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        if (result.requiresVerification) {
          setPendingOtpEmail(form.email.trim().toLowerCase());
          setResendCooldown(60);
          setInfo(result.message || 'Please enter the 6-digit OTP sent to your email.');
        }
      } else {
        const result = await login({ email: form.email, password: form.password });
        if (!result.ok) {
          if (result.requiresVerification) {
            setPendingOtpEmail(form.email.trim().toLowerCase());
            setInfo('Your email is not verified yet. Enter the OTP sent to your email or resend a new code.');
          }
          setError(result.error);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    setError('');
    setInfo('');
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter the 6-digit verification code.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await verifyOtp({ email: pendingOtpEmail, otp });
      if (!result.ok) {
        setError(result.error);
      } else {
        setPendingOtpEmail('');
        setOtp('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setError('');
    setInfo('');
    const result = await resendOtp({ email: pendingOtpEmail });
    if (result.ok) {
      setResendCooldown(60);
      setInfo(result.message || 'A new OTP has been sent to your email.');
    } else {
      setError(result.error);
    }
  };

  const handleGoogleCredential = async (credential) => {
    setError('');
    setInfo('');
    if (mode === 'register' && !form.termsAccepted) {
      setError('You must accept the Terms & Conditions to register.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await loginWithGoogle({
        credential,
        termsAccepted: mode === 'register' ? form.termsAccepted : true,
      });
      if (!result.ok) {
        setError(result.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (user) {
    const displayedOrders = orders.length > 0 ? orders : fallbackOrder ? [fallbackOrder] : [];

    return (
      <div className="bg-[#fcfaf8] min-h-screen py-8 sm:py-10 px-4 md:px-12 font-sans">
        <div className="max-w-5xl mx-auto">
          <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
            {user.avatar?.url && !avatarBroken ? (
              <img
                src={user.avatar.url}
                alt={user.name || 'User avatar'}
                referrerPolicy="no-referrer"
                onError={() => setAvatarBroken(true)}
                className="w-16 h-16 rounded-full object-cover border border-[#e9f0d3] shrink-0"
              />
            ) : mode === 'forgot' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Email address
                </label>
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#a7c957] focus:ring-1 focus:ring-[#a7c957] bg-gray-50"
                />
              </div>

              {info && <p className="text-xs text-[#1f4e3b] bg-[#f4f7ea] p-3 rounded-lg">{info}</p>}
              {error && <p className="text-xs text-red-500">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#1f4e3b] hover:bg-[#153629] disabled:opacity-60 text-white py-3.5 rounded-full font-medium transition-colors"
              >
                {submitting ? 'Sending...' : 'Send Reset Link'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfo('');
                }}
                className="w-full text-center text-xs font-semibold text-[#1f4e3b] hover:underline pt-1"
              >
                Back to sign in
              </button>
            </form>
          ) : (
              <div className="w-16 h-16 rounded-full bg-[#e9f0d3] text-[#1f4e3b] flex items-center justify-center text-xl font-bold shrink-0">
                {user.name?.charAt(0)?.toUpperCase() || 'B'}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-[#3a5a40] truncate">Welcome, {user.name}</h1>
              <p className="text-sm text-gray-500 break-all">{user.email}</p>
              {(user.createdAt || user.joinedAt) && (
                <p className="text-xs text-gray-400 mt-1">
                  Member since{' '}
                  {new Date(user.createdAt || user.joinedAt).toLocaleDateString('en-IN', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(user.role === 'admin' || user.role === 'staff') && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2 text-sm font-medium bg-[#1f4e3b] text-white px-4 py-2 rounded-full hover:bg-[#153629] transition-colors"
                >
                  <LayoutDashboard size={16} /> Admin Panel
                </Link>
              )}
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#1f4e3b] border border-[#1f4e3b]/30 px-4 py-2 rounded-full hover:bg-[#f4f7ea]"
              >
                <LogOut size={16} /> Sign out
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
            <button
              type="button"
              onClick={openCart}
              className="bg-white rounded-2xl border border-gray-100 p-5 text-left hover:shadow-md transition-shadow"
            >
              <ShoppingBag size={24} className="text-[#a7c957] mb-3" />
              <p className="font-semibold text-gray-800">My Cart</p>
              <p className="text-sm text-gray-500">{totalItems} item(s)</p>
            </button>
            <Link
              to="/shop"
              className="bg-white rounded-2xl border border-gray-100 p-5 text-left hover:shadow-md transition-shadow"
            >
              <Heart size={24} className="text-[#a7c957] mb-3" />
              <p className="font-semibold text-gray-800">Continue Shopping</p>
              <p className="text-sm text-gray-500">Browse natural products</p>
            </Link>
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
              <Package size={24} className="text-[#a7c957] mb-3" />
              <p className="font-semibold text-gray-800">Orders</p>
              <p className="text-sm text-gray-500">
                {ordersLoading
                  ? 'Loading...'
                  : displayedOrders.length > 0
                    ? `${displayedOrders.length} order(s)`
                    : 'No orders yet'}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 mt-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4">Your Orders</h2>
            {displayedOrders.length > 0 ? (
              <div className="divide-y divide-gray-100">
                {displayedOrders.map((order) => {
                  const idLabel = order.orderNumber || order.id || order._id;
                  const statusLabel = order.orderStatus || order.status || 'pending';
                  const orderDate = order.createdAt || order.date;
                  const itemCount = order.items?.length || 0;
                  const orderTotal = order.totalAmount ?? order.total ?? 0;

                  return (
                    <div
                      key={order._id || idLabel}
                      className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-gray-800">{idLabel}</p>
                        <p className="text-xs text-gray-500">
                          {orderDate
                            ? new Date(orderDate).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                              })
                            : ''}{' '}
                          · {itemCount} item(s)
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#1f4e3b] bg-[#e9f0d3] px-3 py-1 rounded-full w-max uppercase">
                        {statusLabel}
                      </span>
                      <p className="font-bold text-[#1f4e3b]">{formatPrice(orderTotal)}</p>
                    </div>
                  );
                })}
              </div>
            ) : mode === 'forgot' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Email address
                </label>
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#a7c957] focus:ring-1 focus:ring-[#a7c957] bg-gray-50"
                />
              </div>

              {info && <p className="text-xs text-[#1f4e3b] bg-[#f4f7ea] p-3 rounded-lg">{info}</p>}
              {error && <p className="text-xs text-red-500">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#1f4e3b] hover:bg-[#153629] disabled:opacity-60 text-white py-3.5 rounded-full font-medium transition-colors"
              >
                {submitting ? 'Sending...' : 'Send Reset Link'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfo('');
                }}
                className="w-full text-center text-xs font-semibold text-[#1f4e3b] hover:underline pt-1"
              >
                Back to sign in
              </button>
            </form>
          ) : (
              <p className="text-sm text-gray-500">
                You have not placed an order yet.{' '}
                <Link to="/shop" className="text-[#1f4e3b] font-semibold hover:underline">
                  Start shopping
                </Link>
                .
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#fcfaf8] min-h-screen py-8 sm:py-12 px-4 md:px-12 font-sans">
      <div className="max-w-md mx-auto">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-[#e9f0d3] text-[#1f4e3b] flex items-center justify-center mx-auto mb-4">
            {pendingOtpEmail ? <ShieldCheck size={28} /> : <User size={28} />}
          </div>
          <h1 className="text-2xl font-bold text-[#3a5a40]">
            {pendingOtpEmail
              ? 'Verify your email'
              : mode === 'forgot'
                ? 'Reset password'
                : mode === 'login'
                  ? 'Welcome back'
                  : 'Create your account'}
          </h1>
          <p className="text-sm text-gray-500 mt-2">
            {pendingOtpEmail
              ? `Enter the 6-digit code sent to ${pendingOtpEmail}`
              : mode === 'forgot'
                ? 'Enter your email address to receive a password reset link.'
                : mode === 'login'
                  ? 'Sign in to track orders and check out faster.'
                  : 'Join Baali Ayurveda for a natural care routine.'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          {pendingOtpEmail ? (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label htmlFor="otp" className="block text-sm font-medium text-gray-700 mb-1.5">
                  6-digit Verification OTP
                </label>
                <input
                  id="otp"
                  name="otp"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value);
                    setError('');
                  }}
                  placeholder="123456"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#a7c957] focus:ring-1 focus:ring-[#a7c957] bg-gray-50 tracking-widest text-center font-semibold"
                />
              </div>

              {info && <p className="text-xs text-[#1f4e3b] bg-[#f4f7ea] p-3 rounded-lg">{info}</p>}
              {error && <p className="text-xs text-red-500">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#1f4e3b] hover:bg-[#153629] disabled:opacity-60 text-white py-3.5 rounded-full font-medium transition-colors"
              >
                {submitting ? 'Verifying...' : 'Verify & Sign In'}
              </button>

              <div className="flex items-center justify-between text-xs pt-2">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0}
                  className="text-[#1f4e3b] font-semibold hover:underline disabled:text-gray-400 disabled:no-underline"
                >
                  {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingOtpEmail('');
                    setOtp('');
                    setError('');
                    setInfo('');
                  }}
                  className="text-gray-500 hover:underline"
                >
                  Back to sign in
                </button>
              </div>
            </form>
          ) : mode === 'forgot' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Email address
                </label>
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#a7c957] focus:ring-1 focus:ring-[#a7c957] bg-gray-50"
                />
              </div>

              {info && <p className="text-xs text-[#1f4e3b] bg-[#f4f7ea] p-3 rounded-lg">{info}</p>}
              {error && <p className="text-xs text-red-500">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#1f4e3b] hover:bg-[#153629] disabled:opacity-60 text-white py-3.5 rounded-full font-medium transition-colors"
              >
                {submitting ? 'Sending...' : 'Send Reset Link'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfo('');
                }}
                className="w-full text-center text-xs font-semibold text-[#1f4e3b] hover:underline pt-1"
              >
                Back to sign in
              </button>
            </form>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2 bg-[#f4f2e9] p-1 rounded-full mb-6">
                {['login', 'register'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setMode(tab);
                      setError('');
                      setInfo('');
                    }}
                    className={`py-2 rounded-full text-sm font-medium transition-colors ${
                      mode === tab ? 'bg-white text-[#1f4e3b] shadow-sm' : 'text-gray-500'
                    }`}
                  >
                    {tab === 'login' ? 'Sign In' : 'Register'}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <>
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1.5">
                        Full name
                      </label>
                      <input
                        id="name"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Aarav Sharma"
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#a7c957] focus:ring-1 focus:ring-[#a7c957] bg-gray-50"
                      />
                    </div>
                    <div>
                      <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1.5">
                        Phone number (optional)
                      </label>
                      <input
                        id="phone"
                        name="phone"
                        inputMode="numeric"
                        maxLength={10}
                        value={form.phone}
                        onChange={handleChange}
                        placeholder="9876543210"
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#a7c957] focus:ring-1 focus:ring-[#a7c957] bg-gray-50"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label htmlFor="account-email" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Email address
                  </label>
                  <input
                    id="account-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#a7c957] focus:ring-1 focus:ring-[#a7c957] bg-gray-50"
                  />
                </div>

                {mode !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="account-password" className="block text-sm font-medium text-gray-700">
                        Password
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            setMode('forgot');
                            setError('');
                            setInfo('');
                          }}
                          className="text-xs font-semibold text-[#1f4e3b] hover:underline"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <input
                      id="account-password"
                      name="password"
                      type="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="Minimum 8 characters"
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:border-[#a7c957] focus:ring-1 focus:ring-[#a7c957] bg-gray-50"
                    />
                  </div>
                )}

                {mode === 'register' && (
                  <label className="flex items-start gap-2 text-xs text-gray-600 cursor-pointer">
                    <input
                      type="checkbox"
                      name="termsAccepted"
                      checked={form.termsAccepted}
                      onChange={handleChange}
                      className="mt-0.5 accent-[#1f4e3b]"
                    />
                    <span>
                      I accept the{' '}
                      <Link
                        to="/terms-and-conditions"
                        className="text-[#1f4e3b] font-semibold underline hover:text-[#153629]"
                      >
                        Terms &amp; Conditions
                      </Link>{' '}
                      and{' '}
                      <Link
                        to="/privacy-policy"
                        className="text-[#1f4e3b] font-semibold underline hover:text-[#153629]"
                      >
                        Privacy Policy
                      </Link>
                      .
                    </span>
                  </label>
                )}

                {info && <p className="text-xs text-[#1f4e3b] bg-[#f4f7ea] p-3 rounded-lg">{info}</p>}
                {error && <p className="text-xs text-red-500">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#1f4e3b] hover:bg-[#153629] disabled:opacity-60 text-white py-3.5 rounded-full font-medium transition-colors"
                >
                  {submitting
                    ? 'Please wait...'
                    : mode === 'login'
                      ? 'Sign In'
                      : 'Create Account'}
                </button>
              </form>

              <div className="relative my-5 flex items-center">
                <div className="flex-grow border-t border-gray-200" />
                <span className="mx-3 text-xs uppercase tracking-wider text-gray-400">or</span>
                <div className="flex-grow border-t border-gray-200" />
              </div>

              <GoogleSignInButton
                mode={mode}
                disabled={submitting}
                onCredential={handleGoogleCredential}
                onError={(msg) => {
                  setInfo('');
                  setError(msg);
                }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
