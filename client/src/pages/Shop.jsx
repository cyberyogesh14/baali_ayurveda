import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Leaf, Search, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import Seo, { SITE_URL } from '../components/Seo';
import { categories as defaultCategories } from '../data/products';
import { useProducts } from '../context/ProductsContext';

const sortOptions = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'name', label: 'Name (A-Z)' },
];

export default function Shop() {
  const { products, categories: contextCategories } = useProducts();
  const categories = contextCategories?.length ? contextCategories : defaultCategories;
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') ?? '';
  const activeCategory = searchParams.get('category') ?? 'all';
  const [sort, setSort] = useState('featured');
  const priceCeiling = useMemo(
    () => Math.max(1500, ...products.map((p) => Number(p.price) || 0)),
    [products]
  );
  const [maxPrice, setMaxPrice] = useState(null);
  const effectiveMaxPrice = maxPrice ?? priceCeiling;
  const [showFilters, setShowFilters] = useState(false);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const result = products.filter((product) => {
      const matchesCategory = activeCategory === 'all' || product.category === activeCategory;
      const matchesPrice = product.price <= effectiveMaxPrice;
      const matchesSearch =
        !query ||
        [product.name, product.nameHi, product.short, product.description, ...(product.ingredients ?? [])]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query));
      return matchesCategory && matchesPrice && matchesSearch;
    });

    switch (sort) {
      case 'price-asc':
        return result.sort((a, b) => a.price - b.price);
      case 'price-desc':
        return result.sort((a, b) => b.price - a.price);
      case 'rating':
        return result.sort((a, b) => b.rating - a.rating);
      case 'name':
        return result.sort((a, b) => a.name.localeCompare(b.name));
      default:
        return result.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
  }, [activeCategory, effectiveMaxPrice, products, search, sort]);

  const hasFilters = Boolean(search) || activeCategory !== 'all' || (maxPrice !== null && maxPrice < priceCeiling);

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
    setMaxPrice(null);
    setSort('featured');
  };

  const filtersPanel = (
    <div className="space-y-8">
      <div>
        <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
          <Filter size={16} /> Categories
        </h3>
        <div className="space-y-1">
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => updateParam('category', category.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                activeCategory === category.id
                  ? 'bg-[#1f4e3b] text-white'
                  : 'text-gray-600 hover:bg-[#f4f2e9]'
              }`}
            >
              {category.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-bold text-gray-800 mb-3">Max Price</h3>
        <input
          type="range"
          min="149"
          max={priceCeiling}
          step="50"
          value={Math.min(effectiveMaxPrice, priceCeiling)}
          onChange={(event) => setMaxPrice(Number(event.target.value))}
          className="w-full accent-[#1f4e3b]"
          aria-label="Maximum price"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>₹149</span>
          <span className="font-semibold text-[#1f4e3b]">₹{effectiveMaxPrice}</span>
        </div>
      </div>

      <div className="bg-[#e9f0d3] rounded-2xl p-4">
        <Leaf size={20} className="text-[#1f4e3b] mb-2" />
        <p className="text-sm font-semibold text-[#1f4e3b]">100% Natural</p>
        <p className="text-xs text-[#3a5a40] mt-1">
          Every product is crafted with ethically sourced Ayurvedic herbs.
        </p>
      </div>
    </div>
  );

  const activeCategoryLabel =
    categories.find((cat) => cat.id === activeCategory)?.label || 'All Products';
  const seoTitle =
    activeCategory !== 'all'
      ? `${activeCategoryLabel} — Organic Ayurveda Products | Baali Ayurveda`
      : 'Shop Organic Ayurveda Products | Baali Ayurveda (Bali Ayurveda)';
  const seoDescription =
    activeCategory !== 'all'
      ? `Browse ${activeCategoryLabel} from Baali Ayurveda. 100% pure, chemical-free organic Ayurveda formulations crafted with authentic Indian herbs.`
      : 'Shop pure organic Ayurveda products online from Baali Ayurveda (Bali Ayurveda): herbal dantmanjan, organic soap, herbal shampoo, face wash, bhringraj oil, ashwagandha & more.';
  const shopJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: seoTitle,
      description: seoDescription,
      url: `${SITE_URL}/shop`,
    }),
    [seoTitle, seoDescription]
  );

  return (
    <div className="bg-gray-50 min-h-screen py-10 px-4 md:px-12 font-sans">
      <Seo
        title={seoTitle}
        description={seoDescription}
        keywords={`Baali Ayurveda shop, Bali Ayurveda products, Organic Ayurveda, ${activeCategoryLabel}, buy organic ayurvedic products online India`}
        path="/shop"
        noIndex={Boolean(search.trim())}
        jsonLd={shopJsonLd}
      />
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 text-center">
          <span className="inline-flex items-center gap-2 text-[#a7c957] text-xs font-semibold uppercase tracking-wider">
            <Leaf size={14} /> The Baali Collection
          </span>
          <h1 className="text-3xl md:text-4xl font-bold text-[#3a5a40] mt-2 mb-3">Our Natural Products</h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Explore our range of pure, organic and traditionally crafted Ayurvedic remedies for your daily
            wellness.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-8 flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <input
              type="search"
              value={search}
              onChange={(event) => updateParam('search', event.target.value)}
              placeholder="Search products, ingredients..."
              aria-label="Search products"
              className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#a7c957] bg-gray-50"
            />
            <Search className="absolute left-3 top-3.5 text-gray-400" size={18} />
            {search && (
              <button
                type="button"
                onClick={() => updateParam('search', '')}
                className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600"
                aria-label="Clear search"
              >
                <X size={18} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 w-full lg:w-auto">
            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className="lg:hidden flex items-center justify-center gap-2 border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-700 shrink-0"
            >
              <SlidersHorizontal size={16} /> Filters
            </button>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              aria-label="Sort products"
              className="flex-1 lg:flex-initial min-w-0 border border-gray-200 rounded-xl px-3 sm:px-4 py-3 text-sm text-gray-700 bg-gray-50 focus:outline-none focus:border-[#a7c957]"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="hidden lg:block w-64 shrink-0">
            <div className="bg-white rounded-2xl border border-gray-100 p-5 sticky top-28 lg:top-32">{filtersPanel}</div>
          </aside>

          {showFilters && (
            <div className="lg:hidden bg-white rounded-2xl border border-gray-100 p-5">{filtersPanel}</div>
          )}

          <div className="flex-1">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-gray-600">
                Showing <span className="font-semibold">{filteredProducts.length}</span> product
                {filteredProducts.length === 1 ? '' : 's'}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-[#1f4e3b] hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                <Leaf size={36} className="text-[#a7c957] mx-auto mb-4" />
                <h3 className="font-bold text-gray-800 mb-1">No products found</h3>
                <p className="text-sm text-gray-500 mb-4">Try a different search or clear your filters.</p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="bg-[#1f4e3b] text-white px-6 py-2.5 rounded-full text-sm hover:bg-[#153629] transition-colors"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
