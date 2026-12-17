import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  ChevronRight,
  Heart,
  Leaf,
  Minus,
  PackageCheck,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import ProductCard from '../components/ProductCard';
import Seo, { SITE_URL } from '../components/Seo';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductsContext';
import { formatPrice } from '../data/products';
import { apiFetch } from '../lib/api';

const tabs = ['Description', 'Ingredients', 'How to Use'];

const deliveryItems = [
  { icon: <Truck size={18} />, title: 'Free delivery', desc: 'On orders above ₹499' },
  { icon: <RotateCcw size={18} />, title: 'Easy returns', desc: '7-day return policy' },
  { icon: <ShieldCheck size={18} />, title: 'Secure payment', desc: '100% protected checkout' },
];

const normalizeFetchedProduct = (product) => {
  const imageUrls = Array.isArray(product.images)
    ? product.images.map((img) => (typeof img === 'string' ? img : img?.url)).filter(Boolean)
    : [];
  const rawGallery = Array.isArray(product.gallery) && product.gallery.length ? product.gallery : imageUrls;
  const primaryImage = product.image || rawGallery[0] || '';
  const gallery = rawGallery.length ? rawGallery : [primaryImage].filter(Boolean);
  const categorySlug =
    typeof product.category === 'object' && product.category
      ? product.category.slug || product.category._id
      : product.category;

  return {
    ...product,
    id: product.slug || String(product._id || product.id),
    productId: product._id ? String(product._id) : null,
    category: categorySlug || 'wellness',
    categoryName:
      typeof product.category === 'object' && product.category ? product.category.name : '',
    image: primaryImage,
    gallery,
    reviews: product.numReviews ?? product.reviews ?? 0,
    benefits: Array.isArray(product.benefits) ? product.benefits : [],
    ingredients: Array.isArray(product.ingredients) ? product.ingredients : [],
  };
};

export default function ProductDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem, showToast } = useCart();
  const { isAuthenticated, token } = useAuth();
  const { getProductBySlug, getRelatedProducts } = useProducts();
  const contextProduct = getProductBySlug(slug);
  const [fetchedProduct, setFetchedProduct] = useState(null);
  const [loadingFallback, setLoadingFallback] = useState(false);
  const product = contextProduct || (fetchedProduct?.slug === slug ? fetchedProduct : null);
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [activeTab, setActiveTab] = useState('Description');
  const [wishlisted, setWishlisted] = useState(false);

  useEffect(() => {
    setQty(1);
    setActiveImage(0);
    setActiveTab('Description');
    setWishlisted(false);
    setFetchedProduct(null);
  }, [slug]);

  useEffect(() => {
    if (contextProduct || !slug) {
      setLoadingFallback(false);
      return;
    }
    let cancelled = false;
    setLoadingFallback(true);
    apiFetch(`/api/products/slug/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!cancelled && res?.data) {
          setFetchedProduct(normalizeFetchedProduct(res.data));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingFallback(false);
      });
    return () => {
      cancelled = true;
    };
  }, [contextProduct, slug]);

  useEffect(() => {
    if (!isAuthenticated || !token || !product?.productId) {
      setWishlisted(false);
      return;
    }
    let cancelled = false;
    apiFetch('/api/wishlist', { token })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        setWishlisted(
          list.some(
            (entry) => String(entry.product?._id || entry.product) === String(product.productId)
          )
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, token, product?.productId]);

  const handleToggleWishlist = async () => {
    if (!isAuthenticated || !token) {
      showToast('Please sign in to save items to your wishlist', 'error');
      return;
    }
    if (!product?.productId) return;
    try {
      if (wishlisted) {
        await apiFetch(`/api/wishlist/${product.productId}`, { method: 'DELETE', token });
        setWishlisted(false);
        showToast('Removed from wishlist');
      } else {
        await apiFetch(`/api/wishlist/${product.productId}`, { method: 'POST', token });
        setWishlisted(true);
        showToast('Added to wishlist');
      }
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  if (loadingFallback && !product) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-gray-500 text-sm">
        <Seo title="Loading Product | Baali Ayurveda" path={`/shop/${slug || ''}`} />
        Loading product...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <Seo
          title="Product Not Found | Baali Ayurveda"
          description="This organic Ayurveda product could not be found on Baali Ayurveda."
          path={`/shop/${slug || ''}`}
          noIndex
        />
        <Leaf size={40} className="text-[#a7c957]" />
        <h1 className="text-2xl font-bold text-gray-800">Product not found</h1>
        <p className="text-gray-500">This product may have been moved or is no longer available.</p>
        <Link
          to="/shop"
          className="bg-[#1f4e3b] text-white px-6 py-3 rounded-full text-sm hover:bg-[#153629] transition-colors"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const related = getRelatedProducts(product);
  const discount =
    product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;
  const gallery = product.gallery?.length ? product.gallery : [product.image];
  const inStock = (product.stock ?? 0) > 0;

  const handleBuyNow = () => {
    addItem(product, qty);
    navigate('/checkout');
  };

  const productPath = `/shop/${product.slug || slug}`;
  const productUrl = `${SITE_URL}${productPath}`;
  const productSeoTitle =
    product.seoTitle || `${product.name} — Organic Ayurveda | Baali Ayurveda`;
  const productSeoDescription =
    product.seoDescription ||
    product.description ||
    product.short ||
    `Buy ${product.name} from Baali Ayurveda (Bali Ayurveda) — 100% pure organic Ayurveda formulation.`;
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: product.name,
        description: productSeoDescription,
        image: gallery.filter(Boolean),
        sku: product.sku || product.slug || slug,
        brand: {
          '@type': 'Brand',
          name: 'Baali Ayurveda',
        },
        offers: {
          '@type': 'Offer',
          url: productUrl,
          priceCurrency: 'INR',
          price: Number(product.price) || 0,
          availability: inStock
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
        },
        ...(Number(product.reviews) > 0
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: Number(product.rating) || 4.8,
                reviewCount: Number(product.reviews),
              },
            }
          : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE_URL}/shop` },
          { '@type': 'ListItem', position: 3, name: product.name, item: productUrl },
        ],
      },
    ],
  };

  return (
    <div className="bg-[#fcfaf8] font-sans">
      <Seo
        title={productSeoTitle}
        description={productSeoDescription}
        keywords={`${product.name}, Baali Ayurveda, Bali Ayurveda, Organic Ayurveda, ${(product.ingredients || []).join(', ')}`}
        path={productPath}
        image={product.image}
        type="product"
        jsonLd={productJsonLd}
      />
      <div className="max-w-7xl mx-auto px-4 md:px-12 py-4">
        <nav className="flex items-center gap-1 text-xs text-gray-500" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-[#1f4e3b]">
            Home
          </Link>
          <ChevronRight size={12} />
          <Link to="/shop" className="hover:text-[#1f4e3b]">
            Shop
          </Link>
          <ChevronRight size={12} />
          <span className="text-gray-800 font-medium truncate">{product.name}</span>
        </nav>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-12 pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
          <div>
            <div className="relative bg-white rounded-3xl border border-gray-100 overflow-hidden h-[280px] sm:h-[360px] md:h-[460px] flex items-center justify-center">
              <img
                src={gallery[activeImage]}
                alt={product.name}
                className="w-full h-full object-contain p-5 sm:p-8 mix-blend-multiply"
              />
              {discount > 0 && (
                <span className="absolute top-3 left-3 sm:top-4 sm:left-4 bg-[#d4a373] text-white text-xs font-bold px-3 py-1.5 rounded-full">
                  Save {discount}%
                </span>
              )}
              {product.badge && (
                <span className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-[#1f4e3b] text-white text-xs font-semibold px-3 py-1.5 rounded-full">
                  {product.badge}
                </span>
              )}
            </div>
            {gallery.length > 1 && (
              <div className="flex gap-3 mt-4 overflow-x-auto pb-1">
                {gallery.map((image, index) => (
                  <button
                    key={image}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    className={`w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-xl border-2 bg-white overflow-hidden ${
                      activeImage === index ? 'border-[#a7c957]' : 'border-gray-100'
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.name} ${index + 1}`}
                      className="w-full h-full object-contain p-2 mix-blend-multiply"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="text-xs uppercase tracking-wider text-[#a7c957] font-semibold">
              {product.nameHi}
            </p>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#3a5a40] mt-1">{product.name}</h1>

            <div className="flex flex-wrap items-center gap-2 mt-3">
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, index) => (
                  <Star
                    key={index}
                    size={16}
                    className={
                      index < Math.floor(product.rating)
                        ? 'fill-[#d4a373] text-[#d4a373]'
                        : 'fill-gray-200 text-gray-200'
                    }
                  />
                ))}
              </div>
              <span className="text-sm font-semibold text-gray-700">{product.rating}</span>
              <span className="text-sm text-gray-400">({product.reviews} reviews)</span>
            </div>

            <div className="flex flex-wrap items-end gap-3 mt-5">
              <span className="text-2xl sm:text-3xl font-bold text-[#1f4e3b]">{formatPrice(product.price)}</span>
              {product.mrp > product.price && (
                <span className="text-lg text-gray-400 line-through">{formatPrice(product.mrp)}</span>
              )}
              {discount > 0 && (
                <span className="text-sm font-semibold text-[#a7c957] mb-1">{discount}% off</span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">Inclusive of all taxes</p>

            <p className="text-gray-600 leading-relaxed mt-5">{product.description}</p>

            <ul className="mt-5 space-y-2">
              {(product.benefits ?? []).map((benefit) => (
                <li key={benefit} className="flex items-start gap-2 text-sm text-gray-600">
                  <Check size={16} className="text-[#a7c957] mt-0.5 shrink-0" />
                  {benefit}
                </li>
              ))}
            </ul>

            <div className="mt-6 flex items-center gap-3">
              <div className="flex items-center border border-gray-200 rounded-full bg-white">
                <button
                  type="button"
                  onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                  className="p-3 text-gray-500 hover:text-[#1f4e3b]"
                  aria-label="Decrease quantity"
                >
                  <Minus size={16} />
                </button>
                <span className="w-10 text-center font-semibold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((prev) => Math.min(product.stock ?? 99, prev + 1))}
                  className="p-3 text-gray-500 hover:text-[#1f4e3b]"
                  aria-label="Increase quantity"
                >
                  <Plus size={16} />
                </button>
              </div>
              <span className="text-xs text-gray-500">
                {inStock ? `${product.stock} in stock` : 'Out of stock'}
              </span>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <div className="flex gap-3 sm:contents">
                <button
                  type="button"
                  onClick={() => addItem(product, qty)}
                  disabled={!inStock}
                  className="flex-1 bg-[#1f4e3b] hover:bg-[#153629] disabled:opacity-50 disabled:cursor-not-allowed text-white py-3.5 rounded-full font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <ShoppingCart size={18} /> Add to Cart
                </button>
                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  className={`sm:order-last w-12 h-12 shrink-0 self-center rounded-full border flex items-center justify-center transition-colors ${
                    wishlisted
                      ? 'border-[#d4a373] text-[#d4a373] bg-[#fdf8f3]'
                      : 'border-gray-200 text-gray-500 hover:text-[#d4a373] hover:border-[#d4a373]'
                  }`}
                  aria-label="Add to wishlist"
                >
                  <Heart size={18} className={wishlisted ? 'fill-[#d4a373]' : ''} />
                </button>
              </div>
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={!inStock}
                className="w-full sm:flex-1 bg-[#a7c957] hover:bg-[#8dae45] disabled:opacity-50 disabled:cursor-not-allowed text-white py-3.5 rounded-full font-medium transition-colors"
              >
                Buy Now
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-8">
              {deliveryItems.map((item) => (
                <div key={item.title} className="bg-white rounded-xl border border-gray-100 p-4">
                  <div className="text-[#1f4e3b] mb-2">{item.icon}</div>
                  <p className="text-xs font-semibold text-gray-800">{item.title}</p>
                  <p className="text-[11px] text-gray-500">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 sm:mt-14 bg-white rounded-3xl border border-gray-100 overflow-hidden">
          <div className="flex border-b border-gray-100 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`flex-1 px-3 sm:px-4 py-3.5 sm:py-4 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                  activeTab === tab
                    ? 'text-[#1f4e3b] border-b-2 border-[#a7c957] bg-[#f9f8f4]'
                    : 'text-gray-500 hover:text-[#1f4e3b]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="p-5 sm:p-6 md:p-8 text-sm text-gray-600 leading-relaxed">
            {activeTab === 'Description' && <p>{product.description}</p>}
            {activeTab === 'Ingredients' && (
              <div className="flex flex-wrap gap-2">
                {(product.ingredients ?? []).map((ingredient) => (
                  <span
                    key={ingredient}
                    className="inline-flex items-center gap-1 bg-[#e9f0d3] text-[#1f4e3b] px-3 py-1.5 rounded-full text-xs font-medium"
                  >
                    <Leaf size={12} /> {ingredient}
                  </span>
                ))}
              </div>
            )}
            {activeTab === 'How to Use' && <p>{product.usage}</p>}
          </div>
        </div>

        <div className="mt-8 flex items-start gap-3 bg-[#e9f0d3] rounded-2xl p-5 text-sm text-[#1f4e3b]">
          <PackageCheck size={20} className="shrink-0 mt-0.5" />
          <p>
            Packed with care in recyclable packaging. Store in a cool, dry place away from direct sunlight.
          </p>
        </div>

        {related.length > 0 && (
          <div className="mt-14">
            <div className="flex items-end justify-between mb-6">
              <h2 className="text-2xl font-bold text-[#1f4e3b]">You may also like</h2>
              <Link to="/shop" className="text-sm font-semibold text-[#1f4e3b] hover:underline">
                View all
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
