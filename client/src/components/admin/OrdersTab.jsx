import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Printer, Search } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatPrice } from '../../data/products';
import ThermalInvoiceModal from './ThermalInvoiceModal';
import PaginationBar from './PaginationBar';

const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

const statusColors = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-indigo-100 text-indigo-800',
  shipped: 'bg-purple-100 text-purple-800',
  out_for_delivery: 'bg-cyan-100 text-cyan-800',
  delivered: 'bg-[#e9f0d3] text-[#1f4e3b]',
  cancelled: 'bg-red-100 text-red-700',
};

export default function OrdersTab({ token, onNotify, onOrdersMutated }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, limit: 20 });
  const [updatingId, setUpdatingId] = useState('');
  const [invoiceOrderId, setInvoiceOrderId] = useState('');
  const [autoPrintTrigger, setAutoPrintTrigger] = useState(false);
  const [autoPrintOnConfirm, setAutoPrintOnConfirm] = useState(() => {
    try {
      return localStorage.getItem('baali-auto-print-confirm') === 'true';
    } catch {
      return false;
    }
  });

  const onNotifyRef = useRef(onNotify);
  onNotifyRef.current = onNotify;

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await apiFetch(`/api/admin/orders?${params.toString()}`, { token });
      const list = Array.isArray(res?.data) ? res.data : [];
      setOrders(list);
      setPagination(res?.pagination || { page, pages: 1, total: list.length, limit: 20 });
    } catch (err) {
      onNotifyRef.current(err.message || 'Failed to load orders', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, page, statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(fetchOrders, 200);
    return () => clearTimeout(timer);
  }, [fetchOrders]);

  const toggleAutoPrintSetting = (checked) => {
    setAutoPrintOnConfirm(checked);
    try {
      localStorage.setItem('baali-auto-print-confirm', String(checked));
    } catch {
      // ignore
    }
  };

  const handleStatusChange = async (order, nextStatus) => {
    if (nextStatus === order.orderStatus) return;
    if (nextStatus === 'cancelled' && !window.confirm(`Cancel order ${order.orderNumber} and restore stock?`)) {
      return;
    }

    setUpdatingId(order._id);
    try {
      await apiFetch(`/api/admin/orders/${order._id}/status`, {
        method: 'PUT',
        token,
        body: JSON.stringify({ orderStatus: nextStatus }),
      });
      onNotify(`Order ${order.orderNumber} updated to ${nextStatus.replace(/_/g, ' ')}`, 'success');
      await fetchOrders();
      if (onOrdersMutated) onOrdersMutated();

      if (autoPrintOnConfirm && nextStatus === 'confirmed') {
        setAutoPrintTrigger(true);
        setInvoiceOrderId(order._id);
      }
    } catch (err) {
      onNotify(err.message || 'Failed to update status', 'error');
    } finally {
      setUpdatingId('');
    }
  };

  const openInvoice = (orderId, autoPrint = false) => {
    setAutoPrintTrigger(autoPrint);
    setInvoiceOrderId(orderId);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 flex-1">
          <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-sm">
            <Search size={16} className="absolute left-3.5 top-3 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search Order #, Invoice #, Customer, Phone..."
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-full bg-white focus:outline-none focus:border-[#a7c957]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-auto px-4 py-2 text-sm border border-gray-200 rounded-full bg-white focus:outline-none focus:border-[#a7c957]"
          >
            <option value="all">All Order Statuses</option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st.replace(/_/g, ' ').toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 px-4 py-2 rounded-full cursor-pointer w-full sm:w-max">
          <input
            type="checkbox"
            checked={autoPrintOnConfirm}
            onChange={(e) => toggleAutoPrintSetting(e.target.checked)}
            className="accent-[#1f4e3b]"
          />
          Auto-print thermal invoice on Confirm
        </label>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">No orders found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#f8faf5] border-b border-gray-100 text-xs uppercase text-gray-500">
                <tr>
                  <th className="py-3.5 px-4">Order / Auto Invoice</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Items &amp; Total</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4">Order Status</th>
                  <th className="py-3.5 px-4 text-right">Thermal Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map((order) => {
                  const invNo = order.invoiceNumber || `INV-${order.orderNumber}`;
                  const customerName = order.shippingAddress?.fullName || order.user?.name || 'Customer';
                  const customerPhone = order.shippingAddress?.phone || order.user?.phone || '';
                  const isLocked = order.orderStatus === 'cancelled' || order.orderStatus === 'delivered';

                  return (
                    <tr key={order._id} className="hover:bg-gray-50/70">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#1f4e3b]">{order.orderNumber}</p>
                        <p className="text-xs text-gray-600 font-mono">{invNo}</p>
                        <p className="text-[11px] text-gray-400">
                          {new Date(order.createdAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-gray-800">{customerName}</p>
                        <p className="text-xs text-gray-500">{customerPhone}</p>
                        <p className="text-xs text-gray-400">
                          {order.shippingAddress?.city}, {order.shippingAddress?.state}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-gray-900">{formatPrice(order.totalAmount)}</p>
                        <p className="text-xs text-gray-500">
                          {order.items?.length || 0} item(s)
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs font-semibold uppercase text-gray-700">
                          {order.paymentChannel || order.paymentMethod}
                        </p>
                        <p className="text-xs text-gray-500 uppercase">{order.paymentStatus}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1.5">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold w-max uppercase ${
                              statusColors[order.orderStatus] || 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {order.orderStatus.replace(/_/g, ' ')}
                          </span>
                          <select
                            value={order.orderStatus}
                            disabled={isLocked || updatingId === order._id}
                            onChange={(e) => handleStatusChange(order, e.target.value)}
                            className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white disabled:opacity-50"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st.replace(/_/g, ' ')}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openInvoice(order._id, false)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-[#1f4e3b]/30 text-[#1f4e3b] hover:bg-[#e9f0d3]/60"
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => openInvoice(order._id, true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#1f4e3b] hover:bg-[#153629] text-white"
                          >
                            <Printer size={13} /> Print
                          </button>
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

      <ThermalInvoiceModal
        orderId={invoiceOrderId}
        token={token}
        autoPrint={autoPrintTrigger}
        onClose={() => {
          setInvoiceOrderId('');
          setAutoPrintTrigger(false);
        }}
      />
    </div>
  );
}
