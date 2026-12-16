import React, { useEffect, useState } from 'react';
import { ImagePlus, Loader2, Trash2, UploadCloud, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_EXT_RE = /\.(jpe?g|jfif|png|gif|webp|avif)$/i;
const ALLOWED_IMAGE_MIME_RE = /^image\/(jpe?g|pjpeg|png|gif|webp|avif)$/i;

const splitListInput = (text) =>
  String(text || '')
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);

export default function ProductFormModal({
  isOpen,
  onClose,
  product,
  categories,
  token,
  isAdmin,
  onSaved,
}) {
  const isEdit = Boolean(product?._id);

  const [form, setForm] = useState({
    name: '',
    nameHi: '',
    category: '',
    price: '',
    mrp: '',
    stock: '0',
    sku: '',
    badge: '',
    short: '',
    description: '',
    benefits: '',
    ingredients: '',
    usage: '',
    featured: false,
    isActive: true,
    imageUrl: '',
  });

  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    const categoryId =
      typeof product?.category === 'object' && product?.category
        ? product.category._id || ''
        : product?.category || categories[0]?._id || '';

    const initialExisting = Array.isArray(product?.images) && product.images.length > 0
      ? product.images
          .map((img) =>
            typeof img === 'string'
              ? { url: img, publicId: '' }
              : { url: img?.url || '', publicId: img?.publicId || '' }
          )
          .filter((img) => img.url)
      : product?.image
        ? [{ url: product.image, publicId: '' }]
        : [];

    setForm({
      name: product?.name || '',
      nameHi: product?.nameHi || '',
      category: categoryId,
      price: product?.price !== undefined ? String(product.price) : '',
      mrp: product?.mrp !== undefined ? String(product.mrp) : '',
      stock: product?.stock !== undefined ? String(product.stock) : '0',
      sku: product?.sku || '',
      badge: product?.badge || '',
      short: product?.short || '',
      description: product?.description || '',
      benefits: Array.isArray(product?.benefits) ? product.benefits.join('\n') : '',
      ingredients: Array.isArray(product?.ingredients) ? product.ingredients.join(', ') : '',
      usage: product?.usage || '',
      featured: Boolean(product?.featured),
      isActive: product?.isActive !== undefined ? Boolean(product.isActive) : true,
      imageUrl: '',
    });
    setExistingImages(initialExisting);
    setNewFiles([]);
    setError('');
  }, [isOpen, product, categories]);

  useEffect(() => {
    return () => {
      newFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, [newFiles]);

  if (!isOpen) return null;

  const totalImages = existingImages.length + newFiles.length;
  const priceNum = Number(form.price);
  const mrpNum = Number(form.mrp);
  const computedDiscount =
    !Number.isNaN(priceNum) && !Number.isNaN(mrpNum) && mrpNum > 0 && priceNum < mrpNum
      ? Math.round(((mrpNum - priceNum) / mrpNum) * 100)
      : 0;

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setError('');
  };

  const handleFilePick = (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = '';
    if (picked.length === 0) return;

    const remainingSlots = Math.max(0, 5 - (existingImages.length + newFiles.length));
    if (remainingSlots === 0) {
      setError('Maximum 5 product images allowed.');
      return;
    }

    const validFiles = [];
    const rejectedMessages = [];
    for (const file of picked) {
      if (file.size > MAX_IMAGE_BYTES) {
        rejectedMessages.push(`"${file.name}" exceeds 5 MB.`);
        continue;
      }
      const validExt = ALLOWED_IMAGE_EXT_RE.test(file.name || '');
      const validMime = !file.type || ALLOWED_IMAGE_MIME_RE.test(file.type);
      if (!validExt || !validMime) {
        rejectedMessages.push(`"${file.name}" is not a supported image (jpg, png, webp, avif, gif).`);
        continue;
      }
      validFiles.push(file);
    }

    const accepted = validFiles.slice(0, remainingSlots).map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    if (rejectedMessages.length > 0) {
      setError(rejectedMessages[0]);
    } else if (validFiles.length > remainingSlots) {
      setError(`Only ${remainingSlots} more image(s) can be added (max 5).`);
    } else {
      setError('');
    }
    if (accepted.length > 0) {
      setNewFiles((prev) => [...prev, ...accepted]);
    }
  };

  const removeExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const removeNewFile = (index) => {
    setNewFiles((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const addExternalUrl = () => {
    const trimmed = form.imageUrl.trim();
    if (!trimmed) return;
    if (totalImages >= 5) {
      setError('Maximum 5 product images allowed.');
      return;
    }
    setExistingImages((prev) => [...prev, { url: trimmed, publicId: '' }]);
    setForm((prev) => ({ ...prev, imageUrl: '' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.name.trim()) {
      setError('Product name is required.');
      return;
    }
    if (!form.category) {
      setError('Please select a category.');
      return;
    }
    if (form.price === '' || !Number.isFinite(priceNum) || priceNum < 0) {
      setError('Please enter a valid selling price.');
      return;
    }
    if (form.mrp === '' || !Number.isFinite(mrpNum) || mrpNum < 0) {
      setError('Please enter a valid MRP.');
      return;
    }
    if (priceNum > mrpNum) {
      setError('Selling price cannot exceed MRP.');
      return;
    }
    const stockNum = Number(form.stock);
    if (form.stock === '' || !Number.isInteger(stockNum) || stockNum < 0) {
      setError('Stock quantity must be a whole number (0 or greater).');
      return;
    }

    const body = new FormData();
    body.append('name', form.name.trim());
    body.append('nameHi', form.nameHi.trim());
    body.append('category', form.category);
    body.append('price', String(priceNum));
    body.append('mrp', String(mrpNum));
    body.append('stock', String(stockNum));
    if (form.sku.trim()) body.append('sku', form.sku.trim());
    body.append('badge', form.badge.trim());
    body.append('short', form.short.trim());
    body.append('description', form.description.trim());
    body.append('benefits', JSON.stringify(splitListInput(form.benefits)));
    body.append('ingredients', JSON.stringify(splitListInput(form.ingredients)));
    body.append('usage', form.usage.trim());
    body.append('featured', String(form.featured));

    if (isAdmin && isEdit) {
      body.append('isActive', String(form.isActive));
    }

    const pendingUrl = form.imageUrl.trim();
    const finalExistingImages =
      pendingUrl && existingImages.length + newFiles.length < 5
        ? [...existingImages, { url: pendingUrl, publicId: '' }]
        : existingImages;

    if (isEdit) {
      body.append('existingImages', JSON.stringify(finalExistingImages));
    } else if (finalExistingImages.length > 0) {
      body.append('image', finalExistingImages[0].url);
      body.append('gallery', JSON.stringify(finalExistingImages.map((img) => img.url)));
    }

    newFiles.forEach((item) => {
      body.append('images', item.file);
    });

    setSubmitting(true);
    try {
      const res = await apiFetch(
        isEdit ? `/api/products/${product._id}` : '/api/products',
        {
          method: isEdit ? 'PUT' : 'POST',
          token,
          body,
        }
      );
      onSaved(res.data, isEdit);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save product');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-[#f8faf5]">
          <div>
            <h2 className="text-lg font-bold text-[#1f4e3b]">
              {isEdit ? `Edit Product: ${product.name}` : 'Add New Product'}
            </h2>
            <p className="text-xs text-gray-500">
              Images upload directly to Cloudinary (max 5 images, up to 5 MB each)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-gray-500 hover:bg-gray-100"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {/* Cloudinary Image Uploader */}
          <div className="bg-[#fcfaf8] border border-dashed border-[#a7c957] rounded-2xl p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <div>
                <p className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                  <UploadCloud size={18} className="text-[#1f4e3b]" />
                  Product Pictures ({totalImages}/5)
                </p>
                <p className="text-xs text-gray-500">
                  JPG, PNG, WEBP, AVIF, GIF supported · Stored on Cloudinary
                </p>
              </div>
              <label className="inline-flex items-center gap-2 bg-[#1f4e3b] hover:bg-[#153629] text-white text-xs font-medium px-4 py-2 rounded-full cursor-pointer transition-colors w-max">
                <ImagePlus size={15} />
                Upload Pictures
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                  multiple
                  onChange={handleFilePick}
                  className="hidden"
                />
              </label>
            </div>

            {totalImages > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-3">
                {existingImages.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className="relative group rounded-xl border border-gray-200 bg-white overflow-hidden aspect-square"
                  >
                    <img src={img.url} alt="" className="w-full h-full object-contain p-1" />
                    <span className="absolute bottom-1 left-1 text-[10px] bg-black/60 text-white px-1.5 py-0.5 rounded">
                      {img.publicId ? 'Cloudinary' : 'Saved'}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeExistingImage(idx)}
                      className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full opacity-90 hover:opacity-100"
                      title="Remove image"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
                {newFiles.map((item, idx) => (
                  <div
                    key={item.previewUrl}
                    className="relative group rounded-xl border-2 border-[#a7c957] bg-white overflow-hidden aspect-square"
                  >
                    <img src={item.previewUrl} alt="" className="w-full h-full object-contain p-1" />
                    <span className="absolute bottom-1 left-1 text-[10px] bg-[#1f4e3b] text-white px-1.5 py-0.5 rounded">
                      New
                    </span>
                    <button
                      type="button"
                      onClick={() => removeNewFile(idx)}
                      className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full opacity-90 hover:opacity-100"
                      title="Remove image"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2 mt-3">
              <input
                type="url"
                name="imageUrl"
                value={form.imageUrl}
                onChange={handleChange}
                placeholder="Or paste an image URL (https://...)"
                className="flex-1 px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white focus:outline-none focus:border-[#a7c957]"
              />
              <button
                type="button"
                onClick={addExternalUrl}
                className="px-3 py-2 text-xs font-medium border border-[#1f4e3b]/30 text-[#1f4e3b] rounded-xl hover:bg-[#e9f0d3]/50"
              >
                Add URL
              </button>
            </div>
          </div>

          {/* Core Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Product Name *
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Herbal Dantmanjan"
                className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Hindi Name (optional)
              </label>
              <input
                name="nameHi"
                value={form.nameHi}
                onChange={handleChange}
                placeholder="हर्बल दंतमंजन"
                className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Category *
              </label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
              >
                <option value="">Select Category</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                SKU (auto-generated if empty)
              </label>
              <input
                name="sku"
                value={form.sku}
                onChange={handleChange}
                placeholder="BA-ORAL-001"
                className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Selling Price (₹) *
              </label>
              <input
                name="price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                placeholder="360"
                className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                MRP (₹) * {computedDiscount > 0 && <span className="text-[#1f4e3b]">({computedDiscount}% OFF)</span>}
              </label>
              <input
                name="mrp"
                type="number"
                min="0"
                step="0.01"
                value={form.mrp}
                onChange={handleChange}
                placeholder="450"
                className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Stock Quantity *
              </label>
              <input
                name="stock"
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Badge (e.g. Bestseller, Natural)
              </label>
              <input
                name="badge"
                value={form.badge}
                onChange={handleChange}
                placeholder="Bestseller"
                className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                name="featured"
                checked={form.featured}
                onChange={handleChange}
                className="accent-[#1f4e3b] w-4 h-4"
              />
              Featured on Home Page
            </label>
            {isAdmin && isEdit && (
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={form.isActive}
                  onChange={handleChange}
                  className="accent-[#1f4e3b] w-4 h-4"
                />
                Published / Active in Store
              </label>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Short Summary
            </label>
            <input
              name="short"
              value={form.short}
              onChange={handleChange}
              placeholder="One-line highlight shown on cards"
              className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Full Description
            </label>
            <textarea
              name="description"
              rows="3"
              value={form.description}
              onChange={handleChange}
              placeholder="Detailed description of the product..."
              className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Key Benefits (one per line or comma-separated)
              </label>
              <textarea
                name="benefits"
                rows="3"
                value={form.benefits}
                onChange={handleChange}
                placeholder={'Fights plaque\nSupports healthy gums'}
                className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Ingredients (comma-separated)
              </label>
              <textarea
                name="ingredients"
                rows="3"
                value={form.ingredients}
                onChange={handleChange}
                placeholder="Neem, Clove, Triphala"
                className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              How to Use
            </label>
            <textarea
              name="usage"
              rows="2"
              value={form.usage}
              onChange={handleChange}
              placeholder="Usage instructions..."
              className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
            />
          </div>

          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full text-sm font-medium text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 bg-[#1f4e3b] hover:bg-[#153629] disabled:opacity-60 text-white px-6 py-2.5 rounded-full text-sm font-medium transition-colors"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting
                ? newFiles.length > 0
                  ? 'Uploading & Saving...'
                  : 'Saving...'
                : isEdit
                  ? 'Save Changes'
                  : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
