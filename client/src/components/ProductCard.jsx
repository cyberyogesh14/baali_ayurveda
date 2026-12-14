import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingCart, Star } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatPrice } from '../data/products';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const discount = product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;

  return (
    <motion.div
      whileHover={{ y: -6 }}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
      className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg overflow-hidden flex flex-col"
    >
      <Link to={`/shop/${product.slug}`} className="relative block h-56 bg-[#f7f5ee] overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-contain p-6 mix-blend-multiply group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 left-3 flex flex-col gap-1">
          {product.badge && (
            <span className="bg-[#1f4e3b] text-white text-[10px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full">
              {product.badge}
            </span>
          )}
          {discount > 0 && (
            <span className="bg-[#d4a373] text-white text-[10px] font-semibold px-2 py-1 rounded-full">
              {discount}% OFF
            </span>
          )}
        </div>
        <span className="absolute top-3 right-3 bg-white/90 px-2 py-1 rounded-full text-xs font-bold text-[#1f4e3b] shadow-sm flex items-center gap-1">
          <Star size={12} className="fill-[#d4a373] text-[#d4a373]" />
          {product.rating}
        </span>
      </Link>

      <div className="p-4 flex flex-col flex-1">
        <span className="text-[10px] uppercase tracking-wider text-[#a7c957] font-semibold">
          {product.nameHi ? product.nameHi : 'Baali Ayurveda'}
        </span>
        <Link to={`/shop/${product.slug}`} className="mt-1">
          <h3 className="font-bold text-gray-800 line-clamp-1 hover:text-[#1f4e3b] transition-colors">
            {product.name}
          </h3>
        </Link>
        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{product.short}</p>

        <div className="flex items-center gap-1 mt-3">
          {[...Array(5)].map((_, index) => (
            <Star
              key={index}
              size={12}
              className={
                index < Math.floor(product.rating)
                  ? 'fill-[#d4a373] text-[#d4a373]'
                  : 'fill-gray-200 text-gray-200'
              }
            />
          ))}
          <span className="text-[11px] text-gray-400 ml-1">({product.reviews})</span>
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between gap-2">
          <div>
            <span className="text-lg font-bold text-[#1f4e3b]">{formatPrice(product.price)}</span>
            {product.mrp > product.price && (
              <span className="ml-2 text-xs text-gray-400 line-through">{formatPrice(product.mrp)}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => addItem(product)}
            className="bg-[#a7c957] hover:bg-[#8dae45] text-white p-2.5 rounded-full transition-colors shadow-sm"
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingCart size={18} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
