import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { apiFetch } from '../../lib/api';

export default function SettingsTab({ token, onNotify }) {
  const [form, setForm] = useState({
    storeName: 'Baali Ayurveda',
    storeAddress: '',
    gstin: '',
    invoiceFooter: '',
    contactEmail: '',
    contactPhone: '',
    freeDeliveryThreshold: '499',
    deliveryFee: '49',
    gstPercentage: '0',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const onNotifyRef = useRef(onNotify);
  onNotifyRef.current = onNotify;

  useEffect(() => {
    let cancelled = false;
    apiFetch('/api/settings')
      .then((res) => {
        if (cancelled || !res?.data) return;
        const s = res.data;
        setForm({
          storeName: s.storeName || 'Baali Ayurveda',
          storeAddress: s.storeAddress || '',
          gstin: s.gstin || '',
          invoiceFooter: s.invoiceFooter || 'Thank you for choosing Baali Ayurveda!',
          contactEmail: s.contactEmail || '',
          contactPhone: s.contactPhone || '',
          freeDeliveryThreshold: String(s.freeDeliveryThreshold ?? 499),
          deliveryFee: String(s.deliveryFee ?? 49),
          gstPercentage: String(s.gstPercentage ?? 0),
        });
      })
      .catch((err) => {
        if (!cancelled) onNotifyRef.current(err.message || 'Failed to load settings', 'error');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        token,
        body: JSON.stringify({
          storeName: form.storeName.trim(),
          storeAddress: form.storeAddress.trim(),
          gstin: form.gstin.trim(),
          invoiceFooter: form.invoiceFooter.trim(),
          contactEmail: form.contactEmail.trim(),
          contactPhone: form.contactPhone.trim(),
          freeDeliveryThreshold: Number(form.freeDeliveryThreshold) || 0,
          deliveryFee: Number(form.deliveryFee) || 0,
          gstPercentage: Number(form.gstPercentage) || 0,
        }),
      });
      onNotify('Store & thermal invoice settings saved', 'success');
    } catch (err) {
      onNotify(err.message || 'Failed to update settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="bg-white rounded-2xl border border-gray-100 p-8 text-sm text-gray-500">Loading settings...</div>;
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-gray-100 p-6 max-w-3xl space-y-5"
    >
      <div>
        <h2 className="text-lg font-bold text-[#1f4e3b]">Store &amp; Thermal Invoice Settings</h2>
        <p className="text-xs text-gray-500">
          These details automatically appear on every printed thermal invoice and checkout calculation.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Store Name</label>
          <input
            name="storeName"
            value={form.storeName}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">GSTIN (optional)</label>
          <input
            name="gstin"
            value={form.gstin}
            onChange={handleChange}
            placeholder="06ABCDE1234F1Z5"
            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Store Address (printed on thermal invoice)
          </label>
          <input
            name="storeAddress"
            value={form.storeAddress}
            onChange={handleChange}
            placeholder="Jind, Haryana - 126102, India"
            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Support Email</label>
          <input
            name="contactEmail"
            type="email"
            value={form.contactEmail}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Support Phone</label>
          <input
            name="contactPhone"
            value={form.contactPhone}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Free Delivery Threshold (₹)
          </label>
          <input
            name="freeDeliveryThreshold"
            type="number"
            min="0"
            value={form.freeDeliveryThreshold}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">Delivery Fee (₹)</label>
          <input
            name="deliveryFee"
            type="number"
            min="0"
            value={form.deliveryFee}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">GST % (0-100)</label>
          <input
            name="gstPercentage"
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={form.gstPercentage}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Thermal Invoice Footer Note
          </label>
          <input
            name="invoiceFooter"
            value={form.invoiceFooter}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#a7c957]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 bg-[#1f4e3b] hover:bg-[#153629] disabled:opacity-60 text-white px-6 py-2.5 rounded-full text-sm font-medium transition-colors"
      >
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
        {saving ? 'Saving...' : 'Save Settings'}
      </button>
    </form>
  );
}
