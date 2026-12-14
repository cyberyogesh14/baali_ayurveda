import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { categories as defaultCategories, products as fallbackProducts } from '../data/products';
import { apiFetch } from '../lib/api';

const ProductsContext = createContext(null);

const normalizeProduct = (product) => {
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

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState(fallbackProducts);
  const [categories, setCategories] = useState(defaultCategories);
  const [source, setSource] = useState('static');
  const [loading, setLoading] = useState(true);

  const loadCatalogue = useCallback(async ({ allowEmptyFromApi = false } = {}) => {
    try {
      const [prodRes, catRes] = await Promise.all([
        apiFetch('/api/products?limit=200').catch(() => null),
        apiFetch('/api/categories').catch(() => null),
      ]);

      const rawList = Array.isArray(prodRes?.data)
        ? prodRes.data
        : Array.isArray(prodRes?.products)
          ? prodRes.products
          : null;

      if (rawList && (rawList.length > 0 || allowEmptyFromApi)) {
        setProducts(rawList.map(normalizeProduct));
        setSource('api');
      }

      if (Array.isArray(catRes?.data) && (catRes.data.length > 0 || allowEmptyFromApi)) {
        setCategories([
          { id: 'all', label: 'All Products' },
          ...catRes.data.map((c) => ({ id: c.slug, label: c.name, _id: c._id })),
        ]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalogue({ allowEmptyFromApi: false });
  }, [loadCatalogue]);

  const refreshProducts = useCallback(
    () => loadCatalogue({ allowEmptyFromApi: true }),
    [loadCatalogue]
  );

  const value = useMemo(() => {
    const getProductBySlug = (slug) =>
      products.find(
        (product) =>
          product.slug === slug ||
          String(product.id) === String(slug) ||
          (product.productId && String(product.productId) === String(slug))
      );

    const getProductById = (id) =>
      products.find(
        (product) =>
          product.id === id ||
          (product.productId && String(product.productId) === String(id)) ||
          String(product.slug) === String(id)
      );

    const getFeaturedProducts = () => products.filter((product) => product.featured);

    const getRelatedProducts = (product, limit = 3) =>
      products
        .filter((item) => item.id !== product.id && item.category === product.category)
        .concat(products.filter((item) => item.id !== product.id && item.category !== product.category))
        .slice(0, limit);

    return {
      products,
      categories,
      loading,
      source,
      getProductBySlug,
      getProductById,
      getFeaturedProducts,
      getRelatedProducts,
      refreshProducts,
    };
  }, [categories, products, loading, source, refreshProducts]);

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>;
}

export function useProducts() {
  const context = useContext(ProductsContext);
  if (!context) throw new Error('useProducts must be used within a ProductsProvider');
  return context;
}
