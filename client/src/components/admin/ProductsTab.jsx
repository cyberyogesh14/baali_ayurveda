import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  EyeOff,
  PackagePlus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatPrice } from '../../data/products';
import ProductFormModal from './ProductFormModal';
import PaginationBar from './PaginationBar';

export default function ProductsTab({ token, isAdmin, categories, onNotify, onCatalogueMutated }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, limit: 25 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [busyId, setBusyId] = useState('');
  const onNotifyRef = useRef(onNotify);
  onNotifyRef.current = onNotify;

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '25' });
      if (search.trim()) params.set('search', search.trim());
      if (categoryFilter !== 'all') params.set('category', categoryFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);

      const res = await apiFetch(`/api/admin/products?${params.toString()}`, { token });
      const list = Array.isArray(res?.data) ? res.data : [];
      setProducts(list);
      setPagination(res?.pagination || { page, pages: 1, total: list.length, limit: 25 });
    } catch (err) {
      onNotifyRef.current(err.message || 'Failed to load products', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, page, search, categoryFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchProducts, 200);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (product) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  const handleSaved = async (_, wasEdit) => {
    onNotify(wasEdit ? 'Product updated successfully' : 'Product added successfully', 'success');
    await fetchProducts();
    if (onCatalogueMutated) onCatalogueMutated();
  };

  const handleDeactivate = async (product) => {
    setBusyId(product._id);
    try {
      await apiFetch(`/api/products/${product._id}`, {
        method: 'DELETE',
        token,
      });
      onNotify(`"${product.name}" deactivated`, 'info');
      await fetchProducts();
      if (onCatalogueMutated) onCatalogueMutated();
    } catch (err) {
      onNotify(err.message || 'Failed to deactivate product', 'error');
    } finally {
      setBusyId('');
    }
  };

  const handleReactivate = async (product) => {
    setBusyId(product._id);
    try {
      await apiFetch(`/api/products/${product._id}`, {
        method: 'PUT',
        token,
        body: JSON.stringify({ isActive: true }),
      });
      onNotify(`"${product.name}" is now active`, 'success');
      await fetchProducts();
      if (onCatalogueMutated) onCatalogueMutated();
    } catch (err) {
      onNotify(err.message || 'Failed to activate product', 'error');
    } finally {
      setBusyId('');
    }
  };

  const handlePermanentDelete = async (product) => {
    if (!window.confirm(`Permanently delete "${product.name}" and its Cloudinary images? This cannot be undone.`)) {
      return;
    }
    setBusyId(product._id);
    try {
      await apiFetch(`/api/admin/products/${product._id}/permanent`, {
        method: 'DELETE',
        token,
      });
      onNotify(`"${product.name}" permanently deleted`, 'success');
      await fetchProducts();
      if (onCatalogueMutated) onCatalogueMutated();
    } catch (err) {
      onNotify(err.message || 'Failed to delete product', 'error');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row flex-1 flex-wrap items-stretch sm:items-center gap-3">
          <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-sm">
            <Search size={16} className="absolute left-3.5 top-3 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, Hindi name, SKU..."
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-full bg-white focus:outline-none focus:border-[#a7c957]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-auto px-4 py-2 text-sm border border-gray-200 rounded-full bg-white focus:outline-none focus:border-[#a7c957]"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-auto px-4 py-2 text-sm border border-gray-200 rounded-full bg-white focus:outline-none focus:border-[#a7c957]"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive / Hidden</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="w-full md:w-auto inline-flex items-center justify-center gap-2 bg-[#1f4e3b] hover:bg-[#153629] text-white px-5 py-2.5 rounded-full text-sm font-medium transition-colors shrink-0"
        >
          <PackagePlus size={18} /> Add Product
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">
            No products found. Click <strong>Add Product</strong> to create your first product.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f8faf5] border-b border-gray-100 text-xs uppercase text-gray-500">
                <tr>
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Price / MRP</th>
                  <th className="py-3.5 px-4">Stock</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {products.map((product) => {
                  const thumb =
                    product.image ||
                    product.images?.[0]?.url ||
                    product.gallery?.[0] ||
                    '';
                  const catName =
                    typeof product.category === 'object' && product.category
                      ? product.category.name
                      : '-';

                  return (
                    <tr key={product._id} className="hover:bg-gray-50/70">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-[#f9f8f4] border border-gray-100 flex items-center justify-center overflow-hidden shrink-0">
                            {thumb ? (
                              <img src={thumb} alt={product.name} className="w-full h-full object-contain" />
                            ) : (
                              <span className="text-[10px] text-gray-400">No Img</span>
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-800 flex items-center gap-1.5">
                              {product.name}
                              {product.featured && (
                                <Star size={13} className="text-amber-500 fill-amber-400" title="Featured" />
                              )}
                            </div>
                            {product.nameHi && (
                              <p className="text-xs text-gray-500">{product.nameHi}</p>
                            )}
                            <p className="text-[11px] text-gray-400">SKU: {product.sku || '-'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-gray-600">{catName}</td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#1f4e3b]">{formatPrice(product.price)}</p>
                        {product.mrp > product.price && (
                          <p className="text-xs text-gray-400 line-through">
                            {formatPrice(product.mrp)}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            product.stock === 0
                              ? 'bg-red-100 text-red-700'
                              : product.stock <= 5
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {product.stock} in stock
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            product.isActive
                              ? 'bg-[#e9f0d3] text-[#1f4e3b]'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {product.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(product)}
                            disabled={busyId === product._id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 text-gray-700 hover:bg-gray-100"
                            title="Edit product"
                          >
                            <Edit3 size={14} /> Edit
                          </button>

                          {product.isActive ? (
                            <button
                              type="button"
                              onClick={() => handleDeactivate(product)}
                              disabled={busyId === product._id}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-amber-200 text-amber-800 hover:bg-amber-50"
                              title="Deactivate product"
                            >
                              <EyeOff size={14} /> Hide
                            </button>
                          ) : (
                            isAdmin && (
                              <button
                                type="button"
                                onClick={() => handleReactivate(product)}
                                disabled={busyId === product._id}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                title="Publish product"
                              >
                                <CheckCircle2 size={14} /> Publish
                              </button>
                            )
                          )}

                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handlePermanentDelete(product)}
                              disabled={busyId === product._id}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-red-200 text-red-600 hover:bg-red-50"
                              title="Delete permanently"
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <PaginationBar pagination={pagination} onPageChange={setPage} />
      </div>

      <ProductFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        product={editingProduct}
        categories={categories}
        token={token}
        isAdmin={isAdmin}
        onSaved={handleSaved}
      />
    </div>
  );
}
