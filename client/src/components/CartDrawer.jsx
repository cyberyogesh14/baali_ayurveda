import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/products';

export default function CartDrawer() {
  const {
    items,
    isCartOpen,
    closeCart,
    updateQty,
    removeItem,
    subtotal,
    grossSubtotal,
    shipping,
    gstAmount,
    total,
    totalItems,
    freeShippingThreshold,
  } = useCart();

  useEffect(() => {
    document.body.style.overflow = isCartOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isCartOpen]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeCart]);

  const remainingForFreeShipping = Math.max(freeShippingThreshold - grossSubtotal, 0);

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-[90]">
          <motion.button
            type="button"
            aria-label="Close cart"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.3 }}
            className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div className="flex items-center gap-2 text-[#1f4e3b] font-bold">
                <ShoppingBag size={20} /> Your Cart
                <span className="text-sm font-medium text-gray-500">({totalItems})</span>
              </div>
              <button
                type="button"
                onClick={closeCart}
                className="p-2 rounded-full hover:bg-gray-100 text-gray-500"
                aria-label="Close cart"
              >
                <X size={20} />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
                <div className="w-16 h-16 rounded-full bg-[#f4f2e9] flex items-center justify-center text-[#3a5a40]">
                  <ShoppingBag size={26} />
                </div>
                <div>
                  <p className="font-semibold text-gray-800">आपका कार्ट खाली है</p>
                  <p className="text-sm text-gray-500 mt-1">प्राकृतिक उत्पादों से अपनी देखभाल शुरू करें।</p>
                </div>
                <Link
                  to="/shop"
                  onClick={closeCart}
                  className="bg-[#1f4e3b] hover:bg-[#153629] text-white px-6 py-3 rounded-full text-sm font-medium transition-colors"
                >
                  Shop Products
                </Link>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                  {remainingForFreeShipping > 0 ? (
                    <p className="text-xs text-[#8a6a3a] bg-[#f8f1e3] rounded-lg px-3 py-2">
                      Add {formatPrice(remainingForFreeShipping)} more for free shipping.
                    </p>
                  ) : (
                    <p className="text-xs text-[#1f4e3b] bg-[#e9f0d3] rounded-lg px-3 py-2">
                      You have unlocked free shipping.
                    </p>
                  )}

                  {items.map((item) => (
                    <div key={item.id} className="flex gap-3 border border-gray-100 rounded-xl p-3">
                      <Link to={`/shop/${item.slug}`} onClick={closeCart} className="shrink-0">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-20 h-20 object-contain bg-[#f9f8f4] rounded-lg mix-blend-multiply"
                        />
                      </Link>
                      <div className="flex-1 min-w-0">
                        <Link
                          to={`/shop/${item.slug}`}
                          onClick={closeCart}
                          className="font-semibold text-sm text-gray-800 hover:text-[#1f4e3b] line-clamp-1"
                        >
                          {item.nameHi || item.name}
                        </Link>
                        <p className="text-xs text-gray-500 mt-0.5">{formatPrice(item.price)}</p>
                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center border border-gray-200 rounded-full">
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, item.qty - 1)}
                              className="p-1.5 text-gray-500 hover:text-[#1f4e3b]"
                              aria-label={`Decrease quantity of ${item.name}`}
                            >
                              <Minus size={14} />
                            </button>
                            <span className="w-7 text-center text-xs font-semibold">{item.qty}</span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, item.qty + 1)}
                              className="p-1.5 text-gray-500 hover:text-[#1f4e3b]"
                              aria-label={`Increase quantity of ${item.name}`}
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="text-gray-400 hover:text-red-600"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-gray-100 px-5 py-4 space-y-2">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Subtotal</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Shipping</span>
                    <span>{shipping === 0 ? 'Free' : formatPrice(shipping)}</span>
                  </div>
                  {gstAmount > 0 && (
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>GST</span>
                      <span>{formatPrice(gstAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold text-gray-900 pt-1">
                    <span>Total</span>
                    <span>{formatPrice(total)}</span>
                  </div>
                  <Link
                    to="/checkout"
                    onClick={closeCart}
                    className="mt-2 block w-full bg-[#1f4e3b] hover:bg-[#153629] text-white text-center py-3 rounded-full font-medium transition-colors"
                  >
                    Checkout
                  </Link>
                  <Link
                    to="/cart"
                    onClick={closeCart}
                    className="block w-full text-center text-sm text-[#1f4e3b] py-2 hover:underline"
                  >
                    View full cart
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
