import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Boxes,
  FolderTree,
  IndianRupee,
  LayoutDashboard,
  Lock,
  MessageSquare,
  Package,
  Printer,
  Settings,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { apiFetch } from '../lib/api';
import { formatPrice } from '../data/products';
import ProductsTab from '../components/admin/ProductsTab';
import OrdersTab from '../components/admin/OrdersTab';
import CategoriesTab from '../components/admin/CategoriesTab';
import SettingsTab from '../components/admin/SettingsTab';
import CustomersAndMessagesTab from '../components/admin/CustomersAndMessagesTab';
import ThermalInvoiceModal from '../components/admin/ThermalInvoiceModal';

export default function Admin() {
  const { user, token, authReady, isAdminOrStaff } = useAuth();
  const { showToast } = useCart();
  const { refreshProducts } = useProducts();

  const isAdmin = user?.role === 'admin';
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [dashLoading, setDashLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [quickInvoiceOrderId, setQuickInvoiceOrderId] = useState('');

  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  const notify = useCallback((msg, type = 'success') => {
    showToastRef.current(msg, type);
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!token || !isAdminOrStaff) return;
    setDashLoading(true);
    try {
      const res = await apiFetch('/api/admin/dashboard', { token });
      setDashboard(res?.data || null);
    } catch (err) {
      notify(err.message || 'Failed to load dashboard', 'error');
    } finally {
      setDashLoading(false);
    }
  }, [token, isAdminOrStaff, notify]);

  const loadCategories = useCallback(async () => {
    try {
      const res = await apiFetch('/api/categories');
      setCategories(Array.isArray(res?.data) ? res.data : []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (isAdminOrStaff && token) {
      loadDashboard();
      loadCategories();
    }
  }, [isAdminOrStaff, token, loadDashboard, loadCategories]);

  const handleCatalogueMutated = useCallback(() => {
    loadDashboard();
    refreshProducts();
  }, [loadDashboard, refreshProducts]);

  if (!authReady) {
    return (
      <div className="min-h-[60vh] bg-[#fcfaf8] flex items-center justify-center text-sm text-gray-500">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[65vh] bg-[#fcfaf8] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="w-16 h-16 rounded-full bg-[#e9f0d3] text-[#1f4e3b] flex items-center justify-center">
          <Lock size={28} />
        </div>
        <h1 className="text-2xl font-bold text-[#3a5a40]">Admin Sign In Required</h1>
        <p className="text-sm text-gray-500 max-w-sm">
          Please sign in with an administrator or staff account to manage products, orders, and thermal invoices.
        </p>
        <Link
          to="/account"
          className="bg-[#1f4e3b] hover:bg-[#153629] text-white px-7 py-3 rounded-full text-sm font-medium transition-colors"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  if (!isAdminOrStaff) {
    return (
      <div className="min-h-[65vh] bg-[#fcfaf8] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="w-16 h-16 rounded-full bg-red-100 text-red-700 flex items-center justify-center">
          <Lock size={28} />
        </div>
        <h1 className="text-2xl font-bold text-gray-800">Access Denied</h1>
        <p className="text-sm text-gray-500 max-w-sm">
          Your account ({user.email}) does not have admin or staff privileges.
        </p>
        <Link
          to="/"
          className="bg-[#1f4e3b] hover:bg-[#153629] text-white px-7 py-3 rounded-full text-sm font-medium transition-colors"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { id: 'products', label: 'Products', icon: <Boxes size={16} /> },
    { id: 'orders', label: 'Orders & Invoices', icon: <ShoppingBag size={16} /> },
    { id: 'categories', label: 'Categories', icon: <FolderTree size={16} /> },
    { id: 'customers', label: 'Inbox & Users', icon: <MessageSquare size={16} /> },
    ...(isAdmin ? [{ id: 'settings', label: 'Settings', icon: <Settings size={16} /> }] : []),
  ];

  return (
    <div className="bg-[#fcfaf8] min-h-screen py-6 sm:py-8 px-4 md:px-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#e9f0d3] text-[#1f4e3b] mb-2">
              {user.role} workspace
            </span>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-[#1f4e3b]">
              Baali Ayurveda Admin Panel
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Manage catalogue products with Cloudinary images, orders, and instant thermal printer invoices.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-[#1f4e3b] text-white shadow-sm'
                    : 'bg-[#f4f2e9] text-gray-700 hover:bg-[#e9f0d3]'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {dashLoading ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-sm text-gray-500">
                Loading overview...
              </div>
            ) : dashboard ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {!dashboard.isStaff && (
                    <div className="bg-white rounded-2xl border border-gray-100 p-5">
                      <div className="flex items-center justify-between text-gray-500 text-xs font-semibold uppercase">
                        <span>Total Sales</span>
                        <IndianRupee size={18} className="text-[#1f4e3b]" />
                      </div>
                      <p className="text-2xl font-bold text-[#1f4e3b] mt-2">
                        {formatPrice(dashboard.totalSales || 0)}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">Non-cancelled orders</p>
                    </div>
                  )}

                  <div className="bg-white rounded-2xl border border-gray-100 p-5">
                    <div className="flex items-center justify-between text-gray-500 text-xs font-semibold uppercase">
                      <span>Orders</span>
                      <Package size={18} className="text-[#a7c957]" />
                    </div>
                    <p className="text-2xl font-bold text-gray-900 mt-2">{dashboard.totalOrders}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {dashboard.pendingOrders} pending · {dashboard.deliveredOrders} delivered
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-gray-100 p-5">
                    <div className="flex items-center justify-between text-gray-500 text-xs font-semibold uppercase">
                      <span>Products</span>
                      <Boxes size={18} className="text-[#a7c957]" />
                    </div>
                    <p className="text-2xl font-bold text-gray-900 mt-2">
                      {dashboard.activeProducts} / {dashboard.totalProducts}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {dashboard.outOfStockCount} out of stock
                    </p>
                  </div>

                  {!dashboard.isStaff && (
                    <div className="bg-white rounded-2xl border border-gray-100 p-5">
                      <div className="flex items-center justify-between text-gray-500 text-xs font-semibold uppercase">
                        <span>Customers</span>
                        <Users size={18} className="text-[#a7c957]" />
                      </div>
                      <p className="text-2xl font-bold text-gray-900 mt-2">
                        {dashboard.totalUsers ?? 0}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">Registered shoppers</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <h2 className="text-base font-bold text-gray-800">
                        Recent Orders &amp; Thermal Invoices
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className="text-xs font-semibold text-[#1f4e3b] hover:underline shrink-0"
                      >
                        View all orders
                      </button>
                    </div>
                    {dashboard.recentOrders?.length ? (
                      <div className="divide-y divide-gray-100">
                        {dashboard.recentOrders.map((order) => (
                          <div
                            key={order._id}
                            className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#1f4e3b] truncate">
                                {order.orderNumber}
                              </p>
                              <p className="text-xs text-gray-500 truncate">
                                {order.user?.name || 'Guest'} · {formatPrice(order.totalAmount)} ·{' '}
                                <span className="uppercase">{order.orderStatus}</span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setQuickInvoiceOrderId(order._id)}
                              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#f4f7ea] text-[#1f4e3b] hover:bg-[#e9f0d3]"
                            >
                              <Printer size={13} /> Invoice
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">No recent orders yet.</p>
                    )}
                  </div>

                  <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <h2 className="text-base font-bold text-gray-800 flex items-center gap-2">
                        <AlertTriangle size={16} className="text-amber-600 shrink-0" /> Low Stock Products
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('products')}
                        className="text-xs font-semibold text-[#1f4e3b] hover:underline shrink-0"
                      >
                        Manage stock
                      </button>
                    </div>
                    {dashboard.lowStockProducts?.length ? (
                      <div className="divide-y divide-gray-100">
                        {dashboard.lowStockProducts.map((p) => (
                          <div
                            key={p._id}
                            className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                          >
                            <span className="text-sm font-medium text-gray-800 min-w-0 truncate">{p.name}</span>
                            <span className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                              {p.stock} left
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">All active products have healthy stock.</p>
                    )}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        )}

        {activeTab === 'products' && (
          <ProductsTab
            token={token}
            isAdmin={isAdmin}
            categories={categories}
            onNotify={notify}
            onCatalogueMutated={handleCatalogueMutated}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersTab
            token={token}
            onNotify={notify}
            onOrdersMutated={loadDashboard}
          />
        )}

        {activeTab === 'categories' && (
          <CategoriesTab
            token={token}
            categories={categories}
            onRefreshCategories={async () => {
              await loadCategories();
              refreshProducts();
            }}
            onNotify={notify}
          />
        )}

        {activeTab === 'customers' && (
          <CustomersAndMessagesTab token={token} isAdmin={isAdmin} onNotify={notify} />
        )}

        {activeTab === 'settings' && isAdmin && (
          <SettingsTab token={token} onNotify={notify} />
        )}
      </div>

      <ThermalInvoiceModal
        orderId={quickInvoiceOrderId}
        token={token}
        onClose={() => setQuickInvoiceOrderId('')}
      />
    </div>
  );
}
