import React, { useState } from 'react';
import { FolderPlus, Loader2, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';

export default function CategoriesTab({ token, categories, onRefreshCategories, onNotify }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!name.trim()) {
      onNotify('Category name is required', 'error');
      return;
    }

    const body = new FormData();
    body.append('name', name.trim());
    body.append('description', description.trim());
    if (imageFile) body.append('image', imageFile);

    setSubmitting(true);
    try {
      await apiFetch('/api/categories', {
        method: 'POST',
        token,
        body,
      });
      setName('');
      setDescription('');
      setImageFile(null);
      onNotify('Category created', 'success');
      await onRefreshCategories();
    } catch (err) {
      onNotify(err.message || 'Failed to create category', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (cat) => {
    if (!window.confirm(`Hide category "${cat.name}"?`)) return;
    try {
      await apiFetch(`/api/categories/${cat._id}`, {
        method: 'DELETE',
        token,
      });
      onNotify(`Category "${cat.name}" hidden`, 'info');
      await onRefreshCategories();
    } catch (err) {
      onNotify(err.message || 'Failed to remove category', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4 h-fit"
      >
        <h2 className="text-base font-bold text-[#1f4e3b] flex items-center gap-2">
          <FolderPlus size={18} /> Add Category
        </h2>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Category Name *</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Oral Care"
            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
          <textarea
            rows="3"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Traditional Ayurvedic care..."
            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Category Image (Cloudinary, optional)
          </label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
            onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            className="w-full text-xs text-gray-600"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 bg-[#1f4e3b] hover:bg-[#153629] disabled:opacity-60 text-white py-2.5 rounded-full text-sm font-medium transition-colors"
        >
          {submitting && <Loader2 size={15} className="animate-spin" />}
          {submitting ? 'Saving...' : 'Create Category'}
        </button>
      </form>

      <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-[#f8faf5]">
          <h2 className="text-base font-bold text-[#1f4e3b]">
            Active Categories ({categories.length})
          </h2>
        </div>

        {categories.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">No active categories yet.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {categories.map((cat) => (
              <div key={cat._id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {cat.image?.url ? (
                    <img
                      src={cat.image.url}
                      alt={cat.name}
                      className="w-11 h-11 rounded-xl object-cover border border-gray-100"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-[#e9f0d3] text-[#1f4e3b] font-bold flex items-center justify-center">
                      {cat.name?.charAt(0)?.toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-gray-800">{cat.name}</p>
                    <p className="text-xs text-gray-500">/{cat.slug}</p>
                    {cat.description && (
                      <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{cat.description}</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeactivate(cat)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-red-200 text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={13} /> Hide
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
