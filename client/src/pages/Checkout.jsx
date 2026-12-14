import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  CreditCard,
  Lock,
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
  payment: 'cod',
};

const paymentOptions = [
  { id: 'cod', label: 'Cash on Delivery', desc: 'Pay when your order arrives', icon: <Banknote size={20} /> },
  { id: 'upi', label: 'UPI', desc: 'Google Pay, PhonePe, Paytm', icon: <Smartphone size={20} /> },
  { id: 'card', label: 'Card', desc: 'Credit or debit card', icon: <CreditCard size={20} /> },
];

export default function Checkout() {
  const { items, subtotal, shipping, total, totalItems, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    ...initialForm,
    email: user?.email ?? '',
    firstName: user?.name?.split(' ')[0] ?? '',
    lastName: user?.name?.split(' ').slice(1).join(' ') ?? '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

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

    setSubmitting(true);
    try {
      const { order } = await apiFetch('/api/orders/guest', {
        method: 'POST',
        body: JSON.stringify({
          customer: form,
          payment: form.payment,
          items: items.map((item) => ({
            productId: item.productId || undefined,
            slug: item.slug ?? item.id,
            qty: item.qty,
          })),
        }),
      });

      localStorage.setItem('baali-last-order', JSON.stringify(order));
      clearCart();
      navigate('/order-success');
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      setSubmitting(false);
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
    <div className="bg-[#fcfaf8] min-h-screen py-10 px-4 md:px-12 font-sans">
      <div className="max-w-7xl mx-auto">
        <Link
          to="/cart"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-[#1f4e3b] mb-6"
        >
          <ArrowLeft size={16} /> Back to cart
        </Link>
        <h1 className="text-3xl font-bold text-[#3a5a40] mb-8">Checkout</h1>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-white rounded-2xl border border-gray-100 p-6">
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

            <section className="bg-white rounded-2xl border border-gray-100 p-6">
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

            <section className="bg-white rounded-2xl border border-gray-100 p-6">
              <h2 className="text-lg font-bold text-gray-800 mb-5">Payment Method</h2>
              <div className="space-y-3">
                {paymentOptions.map((option) => (
                  <label
                    key={option.id}
                    className={`flex items-center gap-3 border rounded-xl p-4 cursor-pointer transition-colors ${
                      form.payment === option.id
                        ? 'border-[#a7c957] bg-[#f4f7ea]'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={option.id}
                      checked={form.payment === option.id}
                      onChange={updateField}
                      className="accent-[#1f4e3b]"
                    />
                    <span className="text-[#1f4e3b]">{option.icon}</span>
                    <span className="flex-1">
                      <span className="block text-sm font-semibold text-gray-800">{option.label}</span>
                      <span className="block text-xs text-gray-500">{option.desc}</span>
                    </span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-4">
                Prices and shipping are verified securely by our server on placement. Online payments are processed
                securely via Razorpay.
              </p>
            </section>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl border border-gray-100 p-6 sticky top-40">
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
                    <span className="text-sm font-semibold text-gray-800">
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
                <Lock size={16} /> {submitting ? 'Placing order...' : 'Place Order'}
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
