import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2, Truck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/products';

export default function Cart() {
  const {
    items,
    updateQty,
    removeItem,
    subtotal,
    grossSubtotal,
    savings,
    shipping,
    gstAmount,
    total,
    totalItems,
    freeShippingThreshold,
  } = useCart();

  const remainingForFreeShipping = Math.max(freeShippingThreshold - grossSubtotal, 0);

  if (items.length === 0) {
    return (
      <div className="min-h-[60vh] bg-[#fcfaf8] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="w-20 h-20 rounded-full bg-[#e9f0d3] flex items-center justify-center text-[#1f4e3b]">
          <ShoppingBag size={32} />
        </div>
        <h1 className="text-2xl font-bold text-gray-800">Your cart is empty</h1>
        <p className="text-gray-500 max-w-sm">
          Looks like you have not added anything yet. Discover our natural Ayurvedic care range.
        </p>
        <Link
          to="/shop"
          className="bg-[#1f4e3b] hover:bg-[#153629] text-white px-8 py-3 rounded-full text-sm font-medium transition-colors"
        >
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#fcfaf8] min-h-screen py-8 sm:py-10 px-4 md:px-12 font-sans">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#3a5a40] mb-1">Shopping Cart</h1>
        <p className="text-sm text-gray-500 mb-8">
          {totalItems} item{totalItems === 1 ? '' : 's'} in your cart
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {remainingForFreeShipping > 0 && (
              <div className="bg-[#f8f1e3] text-[#8a6a3a] text-sm rounded-xl px-4 py-3 flex items-center gap-2">
                <Truck size={18} />
                Add {formatPrice(remainingForFreeShipping)} more to unlock free shipping.
              </div>
            )}

            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-gray-100 p-3.5 sm:p-4 flex flex-row gap-3 sm:gap-4"
              >
                <Link to={`/shop/${item.slug}`} className="shrink-0">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-20 h-20 sm:w-28 sm:h-28 object-contain bg-[#f9f8f4] rounded-xl mix-blend-multiply"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/shop/${item.slug}`}
                        className="font-bold text-gray-800 hover:text-[#1f4e3b]"
                      >
                        {item.nameHi || item.name}
                      </Link>
                      <p className="text-xs text-gray-500 mt-0.5">{item.name}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-gray-400 hover:text-red-600"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <div className="mt-auto pt-4 flex items-center justify-between gap-3">
                    <div className="flex items-center border border-gray-200 rounded-full">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, item.qty - 1)}
                        className="p-2 text-gray-500 hover:text-[#1f4e3b]"
                        aria-label={`Decrease quantity of ${item.name}`}
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, item.qty + 1)}
                        className="p-2 text-gray-500 hover:text-[#1f4e3b]"
                        aria-label={`Increase quantity of ${item.name}`}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[#1f4e3b]">{formatPrice(item.price * item.qty)}</p>
                      {item.mrp > item.price && (
                        <p className="text-xs text-gray-400 line-through">
                          {formatPrice(item.mrp * item.qty)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <Link
              to="/shop"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#1f4e3b] hover:underline"
            >
              Continue shopping <ArrowRight size={16} />
            </Link>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 sticky top-28 lg:top-32">
              <h2 className="text-lg font-bold text-gray-800 mb-4">Order Summary</h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                {savings > 0 && (
                  <div className="flex justify-between text-[#a7c957] font-medium">
                    <span>You save</span>
                    <span>-{formatPrice(savings)}</span>
                  </div>
                )}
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
                <div className="border-t border-gray-100 pt-3 flex justify-between text-base font-bold text-gray-900">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>

              <Link
                to="/checkout"
                className="mt-5 block w-full bg-[#1f4e3b] hover:bg-[#153629] text-white text-center py-3 rounded-full font-medium transition-colors"
              >
                Proceed to Checkout
              </Link>

              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-500">
                <ShieldCheck size={14} className="text-[#a7c957]" /> Secure checkout
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
