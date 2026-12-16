import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  CreditCard,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../data/products';
import { apiFetch } from '../lib/api';

const initialForm = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
};

const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

function ensureRazorpayLoaded() {
  if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(typeof window.Razorpay === 'function'), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      // In case it already finished loading or failed silently
      setTimeout(() => resolve(typeof window.Razorpay === 'function'), 1500);
      return;
    }
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(typeof window.Razorpay === 'function');
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

export default function Checkout() {
  const { items, subtotal, shipping, gstAmount, total, totalItems, clearCart } = useCart();
  const { user, token, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    ...initialForm,
    email: user?.email ?? '',
    firstName: user?.name?.split(' ')[0] ?? '',
    lastName: user?.name?.split(' ').slice(1).join(' ') ?? '',
  });
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [razorpayStatus, setRazorpayStatus] = useState({ checked: false, available: true, message: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [paymentPhase, setPaymentPhase] = useState('');
  const [submitError, setSubmitError] = useState('');
  const pendingOrderRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      email: prev.email || user.email || '',
      firstName: prev.firstName || user.name?.split(' ')[0] || '',
      lastName: prev.lastName || user.name?.split(' ').slice(1).join(' ') || '',
      phone: prev.phone || user.phone || '',
    }));
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    apiFetch('/api/payments/razorpay/status')
      .then((res) => {
        if (cancelled) return;
        const data = res?.data || {};
        setRazorpayStatus({
          checked: true,
          available: Boolean(data.available),
          message: data.message || '',
        });
      })
      .catch(() => {
        if (!cancelled) {
          setRazorpayStatus({ checked: true, available: false, message: '' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.firstName.trim()) nextErrors.firstName = 'First name is required';
    if (!form.lastName.trim()) nextErrors.lastName = 'Last name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = 'Enter a valid email';
    if (!/^\d{10}$/.test(form.phone.replace(/\D/g, ''))) nextErrors.phone = 'Enter a 10-digit phone number';
    if (!form.address.trim()) nextErrors.address = 'Address is required';
    if (!form.city.trim()) nextErrors.city = 'City is required';
    if (!form.state.trim()) nextErrors.state = 'State is required';
    if (!/^\d{6}$/.test(form.pincode)) nextErrors.pincode = 'Enter a 6-digit pincode';
    return nextErrors;
  };

  const syncServerCart = async () => {
    await apiFetch('/api/cart', { method: 'DELETE', token }).catch(() => {});
    for (const item of items) {
      const productId = item.productId || (item._id ? String(item._id) : null);
      if (!productId) continue;
      await apiFetch('/api/cart', {
        method: 'POST',
        token,
        body: JSON.stringify({ productId, quantity: item.qty }),
      });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    setSubmitError('');
    if (Object.keys(nextErrors).length > 0) {
      const firstField = Object.keys(nextErrors)[0];
      document.getElementById(firstField)?.focus();
      return;
    }

    const customerPayload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    };
    const shippingAddressPayload = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
    };
    const itemsPayload = items.map((item) => ({
      productId: item.productId || (item._id ? String(item._id) : undefined),
      slug: item.slug ?? item.id,
      qty: item.qty,
    }));

    setSubmitting(true);
    setPaymentPhase('creating');

    try {
      if (paymentMethod === 'cod') {
        const codRes = await apiFetch('/api/orders/guest', {
          method: 'POST',
          ...(isAuthenticated && token ? { token } : {}),
          body: JSON.stringify({
            customer: customerPayload,
            shippingAddress: shippingAddressPayload,
            payment: 'cod',
            items: itemsPayload,
          }),
        });
        const confirmedOrder = codRes.order || codRes.data;
        localStorage.setItem(
          'baali-last-order',
          JSON.stringify({ ...confirmedOrder, userId: user?._id || null })
        );
        clearCart();
        navigate('/order-success');
        return;
      }

      const statusRes = await apiFetch('/api/payments/razorpay/status').catch(() => null);
      if (statusRes?.data && !statusRes.data.available) {
        setRazorpayStatus({
          checked: true,
          available: false,
          message: statusRes.data.message || '',
        });
        throw new Error(
          statusRes.data.message ||
            'Online payments are temporarily unavailable. Please choose Cash on Delivery.'
        );
      }

      const sdkReady = await ensureRazorpayLoaded();
      if (!sdkReady) {
        throw new Error(
          'Unable to load Razorpay payment gateway. Please check your connection and try again.'
        );
      }

      const useAuthEndpoints = Boolean(isAuthenticated && token);
      let createRes;

      if (useAuthEndpoints) {
        await syncServerCart();
        createRes = await apiFetch('/api/payments/razorpay/create-order', {
          method: 'POST',
          token,
          body: JSON.stringify({
            shippingAddress: shippingAddressPayload,
          }),
        });
      } else {
        createRes = await apiFetch('/api/payments/razorpay/guest/create-order', {
          method: 'POST',
          body: JSON.stringify({
            customer: customerPayload,
            shippingAddress: shippingAddressPayload,
            items: itemsPayload,
            pendingOrderId: pendingOrderRef.current?.internalOrderId || undefined,
            pendingRazorpayOrderId: pendingOrderRef.current?.razorpayOrderId || undefined,
          }),
        });
      }

      const orderData = createRes.data || createRes;
      const razorpayOrderId = orderData.razorpayOrderId || orderData.order_id;
      const razorpayKeyId = orderData.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID;

      if (!razorpayOrderId || !razorpayKeyId) {
        throw new Error('Payment gateway could not initialize this order. Please try again.');
      }

      pendingOrderRef.current = {
        internalOrderId: orderData.internalOrderId,
        razorpayOrderId,
      };

      const options = {
        key: razorpayKeyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'Baali Ayurveda',
        description: orderData.orderNumber
          ? `Order ${orderData.orderNumber}`
          : 'Baali Ayurveda Order',
        order_id: razorpayOrderId,
        prefill: {
          name: `${form.firstName.trim()} ${form.lastName.trim()}`.trim(),
          email: form.email.trim(),
          contact: form.phone.replace(/\D/g, ''),
        },
        theme: {
          color: '#1f4e3b',
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            setPaymentPhase('');
            setSubmitError(
              'Payment was cancelled. Your cart items are saved—click Pay Now to try again.'
            );
          },
        },
        handler: async (response) => {
          setPaymentPhase('verifying');
          setSubmitError('');
          try {
            const verifyRes = useAuthEndpoints
              ? await apiFetch('/api/payments/razorpay/verify', {
                  method: 'POST',
                  token,
                  body: JSON.stringify({
                    internalOrderId: orderData.internalOrderId,
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                  }),
                })
              : await apiFetch('/api/payments/razorpay/guest/verify', {
                  method: 'POST',
                  body: JSON.stringify({
                    internalOrderId: orderData.internalOrderId,
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                    customer: {
                      firstName: form.firstName.trim(),
                      lastName: form.lastName.trim(),
                      email: form.email.trim(),
                    },
                  }),
                });

            const confirmedOrder = verifyRes.order || verifyRes.data;
            pendingOrderRef.current = null;
            localStorage.setItem(
              'baali-last-order',
              JSON.stringify({ ...confirmedOrder, userId: user?._id || null })
            );
            clearCart();
            navigate('/order-success');
          } catch (verifyError) {
            setSubmitting(false);
            setPaymentPhase('');
            setSubmitError(
              verifyError.message ||
                'Payment verification failed. Please contact support if money was debited.'
            );
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (failure) => {
        const reason =
          failure?.error?.description ||
          failure?.error?.reason ||
          'Payment failed. Please try again.';
        setSubmitting(false);
        setPaymentPhase('');
        setSubmitError(reason);
      });
      setPaymentPhase('checkout');
      rzp.open();
    } catch (error) {
      setSubmitting(false);
      setPaymentPhase('');
      setSubmitError(error.message || 'Unable to start payment. Please try again.');
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-[60vh] bg-[#fcfaf8] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="w-20 h-20 rounded-full bg-[#e9f0d3] flex items-center justify-center text-[#1f4e3b]">
          <ShoppingBag size={32} />
        </div>
        <h1 className="text-2xl font-bold text-gray-800">Your cart is empty</h1>
        <p className="text-gray-500 max-w-sm">Add a few products before heading to checkout.</p>
        <Link
          to="/shop"
          className="bg-[#1f4e3b] hover:bg-[#153629] text-white px-8 py-3 rounded-full text-sm font-medium transition-colors"
        >
          Shop Products
        </Link>
      </div>
    );
  }

  const inputClass = (field) =>
    `w-full px-4 py-3 border rounded-xl focus:outline-none focus:border-[#a7c957] focus:ring-1 focus:ring-[#a7c957] bg-gray-50 transition-colors ${
      errors[field] ? 'border-red-400' : 'border-gray-200'
    }`;

  const renderError = (field) =>
    errors[field] ? <p className="text-xs text-red-500 mt-1">{errors[field]}</p> : null;

  return (
    <div className="bg-[#fcfaf8] min-h-screen py-8 sm:py-10 px-4 md:px-12 font-sans">
      <div className="max-w-7xl mx-auto">
        <Link
          to="/cart"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-[#1f4e3b] mb-4 sm:mb-6"
        >
          <ArrowLeft size={16} /> Back to cart
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#3a5a40] mb-6 sm:mb-8">Checkout</h1>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6">
              <h2 className="text-lg font-bold text-gray-800 mb-5">Contact Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-1.5">
                    First name
                  </label>
                  <input
                    id="firstName"
                    name="firstName"
                    value={form.firstName}
                    onChange={updateField}
                    className={inputClass('firstName')}
                    placeholder="Aarav"
                  />
                  {renderError('firstName')}
                </div>
                <div>
                  <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Last name
                  </label>
                  <input
                    id="lastName"
                    name="lastName"
                    value={form.lastName}
                    onChange={updateField}
                    className={inputClass('lastName')}
                    placeholder="Sharma"
                  />
                  {renderError('lastName')}
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Email
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={updateField}
                    className={inputClass('email')}
                    placeholder="you@example.com"
                  />
                  {renderError('email')}
                </div>
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Phone
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    inputMode="numeric"
                    value={form.phone}
                    onChange={updateField}
                    className={inputClass('phone')}
                    placeholder="9876543210"
                    maxLength={10}
                  />
                  {renderError('phone')}
                </div>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6">
              <h2 className="text-lg font-bold text-gray-800 mb-5">Shipping Address</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Address
                  </label>
                  <textarea
                    id="address"
                    name="address"
                    rows="3"
                    value={form.address}
                    onChange={updateField}
                    className={`${inputClass('address')} resize-none`}
                    placeholder="House number, street, locality"
                  />
                  {renderError('address')}
                </div>
                <div>
                  <label htmlFor="city" className="block text-sm font-medium text-gray-700 mb-1.5">
                    City
                  </label>
                  <input
                    id="city"
                    name="city"
                    value={form.city}
                    onChange={updateField}
                    className={inputClass('city')}
                    placeholder="Jind"
                  />
                  {renderError('city')}
                </div>
                <div>
                  <label htmlFor="state" className="block text-sm font-medium text-gray-700 mb-1.5">
                    State
                  </label>
                  <input
                    id="state"
                    name="state"
                    value={form.state}
                    onChange={updateField}
                    className={inputClass('state')}
                    placeholder="Haryana"
                  />
                  {renderError('state')}
                </div>
                <div>
                  <label htmlFor="pincode" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Pincode
                  </label>
                  <input
                    id="pincode"
                    name="pincode"
                    inputMode="numeric"
                    value={form.pincode}
                    onChange={updateField}
                    className={inputClass('pincode')}
                    placeholder="126102"
                    maxLength={6}
                  />
                  {renderError('pincode')}
                </div>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6">
              <h2 className="text-lg font-bold text-gray-800 mb-5">Payment Method</h2>
              <div className="space-y-3">
                {[
                  {
                    id: 'upi',
                    title: 'UPI (GPay, PhonePe, Paytm)',
                    desc: 'Instant online payment via Razorpay',
                    icon: <Smartphone size={20} />,
                    badge: 'Razorpay',
                    online: true,
                  },
                  {
                    id: 'card',
                    title: 'Credit / Debit Card / NetBanking',
                    desc: 'Pay securely via Razorpay',
                    icon: <CreditCard size={20} />,
                    badge: 'Razorpay',
                    online: true,
                  },
                  {
                    id: 'cod',
                    title: 'Cash on Delivery (COD)',
                    desc: 'Pay with cash or UPI when your order arrives',
                    icon: <Banknote size={20} />,
                    badge: 'COD',
                    online: false,
                  },
                ].map((opt) => {
                  const selected = paymentMethod === opt.id;
                  const unavailable = opt.online && razorpayStatus.checked && !razorpayStatus.available;
                  return (
                    <label
                      key={opt.id}
                      className={`flex flex-wrap sm:flex-nowrap items-center gap-3 border rounded-xl p-4 cursor-pointer transition-colors ${
                        selected
                          ? 'border-[#a7c957] bg-[#f4f7ea]'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      } ${unavailable ? 'opacity-60' : ''}`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={opt.id}
                        checked={selected}
                        onChange={() => {
                          setPaymentMethod(opt.id);
                          setSubmitError('');
                        }}
                        className="accent-[#1f4e3b]"
                      />
                      <span className="text-[#1f4e3b] shrink-0">{opt.icon}</span>
                      <div className="flex-1 min-w-0">
                        <span className="block text-sm font-semibold text-gray-800">{opt.title}</span>
                        <span className="block text-xs text-gray-500">
                          {unavailable ? 'Currently unavailable — please use Cash on Delivery' : opt.desc}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-[#1f4e3b] bg-white px-2.5 py-1 rounded-full border border-[#a7c957]/60">
                        {opt.badge}
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="text-xs text-gray-500 mt-4 flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-[#1f4e3b] shrink-0" />
                Prices, taxes, and shipping are verified securely by our server before order confirmation.
              </p>
            </section>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 sticky top-28 lg:top-32">
              <h2 className="text-lg font-bold text-gray-800 mb-4">
                Order Summary ({totalItems})
              </h2>
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-14 h-14 object-contain bg-[#f9f8f4] rounded-lg mix-blend-multiply"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 line-clamp-1">
                        {item.nameHi || item.name}
                      </p>
                      <p className="text-xs text-gray-500">Qty {item.qty}</p>
                    </div>
                    <span className="text-sm font-semibold text-gray-800 shrink-0">
                      {formatPrice(item.price * item.qty)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-100 mt-4 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Shipping</span>
                  <span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
                </div>
                {gstAmount > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>GST</span>
                    <span>{formatPrice(gstAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-100">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>

              {submitError && (
                <p className="mt-4 text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-5 w-full bg-[#1f4e3b] hover:bg-[#153629] disabled:opacity-60 disabled:cursor-not-allowed text-white py-3.5 rounded-full font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <Lock size={16} />{' '}
                {submitting
                  ? paymentPhase === 'verifying'
                    ? 'Verifying payment...'
                    : paymentPhase === 'checkout'
                      ? 'Complete payment in Razorpay...'
                      : paymentMethod === 'cod'
                        ? 'Placing order...'
                        : 'Initializing payment...'
                  : paymentMethod === 'cod'
                    ? `Place COD Order (${formatPrice(total)})`
                    : `Pay ${formatPrice(total)}`}
              </button>
              <p className="text-[11px] text-gray-500 text-center mt-3 leading-relaxed">
                By placing this order you agree to our{' '}
                <Link to="/terms-and-conditions" className="text-[#1f4e3b] underline">
                  Terms &amp; Conditions
                </Link>
                ,{' '}
                <Link to="/privacy-policy" className="text-[#1f4e3b] underline">
                  Privacy Policy
                </Link>
                ,{' '}
                <Link to="/refund-policy" className="text-[#1f4e3b] underline">
                  Refund Policy
                </Link>
                , and{' '}
                <Link to="/shipping-policy" className="text-[#1f4e3b] underline">
                  Shipping Policy
                </Link>
                .
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
